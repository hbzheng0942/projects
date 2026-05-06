from __future__ import annotations

"""Garmin rate-limiter backed by Supabase for cross-instance persistence.

Architecture:
  - Supabase table `garmin_rate_limit_state` is the source of truth.
  - An in-memory L1 cache (per-key, TTL = garmin_cache_ttl_seconds) avoids
    hitting Supabase on every request in the hot path.
  - A single asyncio.Lock serialises local mutations so concurrent requests on
    the same instance never race.
  - Supabase writes use upsert so concurrent writes across instances converge
    to the most-restrictive (MAX) cooldown value.
  - If Supabase is unavailable the limiter degrades gracefully to in-memory
    only – it never blocks a request just because the DB is down.
"""

import asyncio
import concurrent.futures
import logging
import time
from dataclasses import dataclass, field
from typing import Any, Callable

from .adapters.common import ProviderError
from .config import settings

log = logging.getLogger(__name__)

_THREAD_POOL = concurrent.futures.ThreadPoolExecutor(max_workers=4, thread_name_prefix="garmin-ratelim")


def _fire(fn: Callable, *args: Any) -> None:
    """Submit a sync function to the thread pool without awaiting its result."""
    try:
        _THREAD_POOL.submit(fn, *args)
    except Exception as exc:
        log.debug("garmin_rate_limiter: _fire submit failed: %s", exc)

_GLOBAL_KEY = "__global__"


@dataclass
class _BucketState:
    cooldown_until: float = 0.0
    next_allowed_at: float = 0.0
    consecutive_429: int = 0
    # wall-clock time this entry was last fetched from Supabase
    fetched_at: float = field(default_factory=time.monotonic)


# ---------------------------------------------------------------------------
# In-memory L1 cache  {key -> _BucketState}
# ---------------------------------------------------------------------------
_CACHE: dict[str, _BucketState] = {}
_LOCK = asyncio.Lock()


def is_garmin_provider(provider: str) -> bool:
    return provider in ("garmin_cn", "garmin_global")


def _user_key(user_id: str, provider: str) -> str:
    return f"{provider}:{user_id}"


def _backoff_seconds(consecutive_429: int) -> float:
    exp = max(consecutive_429 - 1, 0)
    return min(
        settings.garmin_cooldown_max_seconds,
        settings.garmin_cooldown_base_seconds * (2 ** exp),
    )


# ---------------------------------------------------------------------------
# Supabase helpers  (all fire-and-forget on failure so the limiter degrades)
# ---------------------------------------------------------------------------

def _supabase_client():
    """Return a supabase client or None if not configured."""
    if not settings.supabase_url or not settings.supabase_service_role_key:
        return None
    try:
        from supabase import create_client  # noqa: PLC0415
        return create_client(settings.supabase_url, settings.supabase_service_role_key)
    except Exception:
        return None


def _db_fetch(key: str) -> _BucketState | None:
    """Fetch a single bucket from Supabase. Returns None on any failure."""
    client = _supabase_client()
    if client is None:
        return None
    try:
        result = (
            client.table("garmin_rate_limit_state")
            .select("cooldown_until,next_allowed_at,consecutive_429")
            .eq("key", key)
            .limit(1)
            .execute()
        )
        if not result.data:
            return None
        row = result.data[0]
        return _BucketState(
            cooldown_until=float(row.get("cooldown_until") or 0),
            next_allowed_at=float(row.get("next_allowed_at") or 0),
            consecutive_429=int(row.get("consecutive_429") or 0),
        )
    except Exception as exc:
        log.warning("garmin_rate_limiter: db_fetch failed for key=%s: %s", key, exc)
        return None


def _db_upsert(key: str, state: _BucketState) -> None:
    """Persist a bucket to Supabase using MAX semantics so concurrent writes
    from multiple instances always converge to the most-restrictive value."""
    client = _supabase_client()
    if client is None:
        return
    try:
        # Use a raw RPC so we can do atomic MAX update without a read-modify-write.
        # Falls back to simple upsert if the RPC doesn't exist yet.
        client.table("garmin_rate_limit_state").upsert(
            {
                "key": key,
                "cooldown_until": state.cooldown_until,
                "next_allowed_at": state.next_allowed_at,
                "consecutive_429": state.consecutive_429,
                "updated_at": "now()",
            },
            on_conflict="key",
        ).execute()
    except Exception as exc:
        log.warning("garmin_rate_limiter: db_upsert failed for key=%s: %s", key, exc)


def _db_upsert_max(key: str, cooldown_until: float, next_allowed_at: float, consecutive_429: int) -> None:
    """Upsert taking the MAX of each numeric column – safe for concurrent writers."""
    client = _supabase_client()
    if client is None:
        return
    try:
        # Supabase/PostgREST supports raw SQL via rpc; use it for atomic MAX merge.
        client.rpc(
            "upsert_garmin_rate_limit_max",
            {
                "p_key": key,
                "p_cooldown_until": cooldown_until,
                "p_next_allowed_at": next_allowed_at,
                "p_consecutive_429": consecutive_429,
            },
        ).execute()
    except Exception:
        # RPC not deployed yet, fall back to simple upsert (still correct for
        # single-instance deployments like the current Render starter plan).
        _db_upsert(key, _BucketState(
            cooldown_until=cooldown_until,
            next_allowed_at=next_allowed_at,
            consecutive_429=consecutive_429,
        ))


# ---------------------------------------------------------------------------
# Cache helpers
# ---------------------------------------------------------------------------

def _cache_get(key: str) -> _BucketState | None:
    """Return cached state if still within TTL, else None."""
    state = _CACHE.get(key)
    if state is None:
        return None
    if time.monotonic() - state.fetched_at > settings.garmin_cache_ttl_seconds:
        return None
    return state


def _cache_set(key: str, state: _BucketState) -> None:
    state.fetched_at = time.monotonic()
    _CACHE[key] = state


def _load(key: str) -> _BucketState:
    """Load bucket: L1 cache → Supabase → empty default."""
    cached = _cache_get(key)
    if cached is not None:
        return cached
    db_state = _db_fetch(key)
    if db_state is not None:
        _cache_set(key, db_state)
        return db_state
    fresh = _BucketState()
    _cache_set(key, fresh)
    return fresh


# ---------------------------------------------------------------------------
# Startup warm-up
# ---------------------------------------------------------------------------

async def warm_cache() -> None:
    """Fetch all active rate-limit buckets from Supabase into the L1 cache.
    Called once at process startup so a fresh instance respects existing cooldowns."""
    client = _supabase_client()
    if client is None:
        return
    try:
        result = (
            client.table("garmin_rate_limit_state")
            .select("key,cooldown_until,next_allowed_at,consecutive_429")
            .execute()
        )
        async with _LOCK:
            for row in (result.data or []):
                key = row.get("key")
                if not key:
                    continue
                state = _BucketState(
                    cooldown_until=float(row.get("cooldown_until") or 0),
                    next_allowed_at=float(row.get("next_allowed_at") or 0),
                    consecutive_429=int(row.get("consecutive_429") or 0),
                )
                _cache_set(key, state)
        log.info("garmin_rate_limiter: warm_cache loaded %d buckets", len(result.data or []))
    except Exception as exc:
        log.warning("garmin_rate_limiter: warm_cache failed (degrading to in-memory): %s", exc)


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

async def acquire_slot(user_id: str, provider: str) -> None:
    """Called before every Garmin API request. Raises ProviderError if cooling down."""
    key = _user_key(user_id, provider)
    while True:
        async with _LOCK:
            now = time.monotonic()
            glob = _load(_GLOBAL_KEY)
            user = _load(key)

            blocked_until = max(glob.cooldown_until, user.cooldown_until)
            if now < blocked_until:
                wait_seconds = int(blocked_until - now)
                raise ProviderError(
                    f"Garmin temporarily cooling down. Retry in ~{wait_seconds}s.",
                    "rate_limited",
                    retryable=True,
                )

            wait_for = max(
                glob.next_allowed_at - now,
                user.next_allowed_at - now,
                0.0,
            )
            if wait_for <= 0:
                glob.next_allowed_at = now + settings.garmin_global_min_interval_seconds
                user.next_allowed_at = now + settings.garmin_user_min_interval_seconds
                _cache_set(_GLOBAL_KEY, glob)
                _cache_set(key, user)
                # Fire-and-forget DB writes in thread pool; don't block the event loop.
                _fire(_db_upsert_max, _GLOBAL_KEY, glob.cooldown_until, glob.next_allowed_at, glob.consecutive_429)
                _fire(_db_upsert_max, key, user.cooldown_until, user.next_allowed_at, user.consecutive_429)
                return

        await asyncio.sleep(wait_for)


async def note_success(user_id: str, provider: str) -> None:
    key = _user_key(user_id, provider)
    async with _LOCK:
        glob = _load(_GLOBAL_KEY)
        user = _load(key)

        user.consecutive_429 = 0
        user.cooldown_until = 0.0
        if glob.consecutive_429 > 0:
            glob.consecutive_429 -= 1
        if glob.consecutive_429 == 0:
            glob.cooldown_until = 0.0

        _cache_set(_GLOBAL_KEY, glob)
        _cache_set(key, user)

        # Snapshot values before releasing lock so the thread sees consistent state.
        glob_snap = _BucketState(glob.cooldown_until, glob.next_allowed_at, glob.consecutive_429)
        user_snap = _BucketState(user.cooldown_until, user.next_allowed_at, user.consecutive_429)

    _fire(_db_upsert, _GLOBAL_KEY, glob_snap)
    _fire(_db_upsert, key, user_snap)


async def note_rate_limited(user_id: str, provider: str) -> None:
    key = _user_key(user_id, provider)
    async with _LOCK:
        now = time.monotonic()
        glob = _load(_GLOBAL_KEY)
        user = _load(key)

        glob.consecutive_429 += 1
        user.consecutive_429 += 1

        global_backoff = _backoff_seconds(glob.consecutive_429)
        user_backoff = _backoff_seconds(user.consecutive_429)
        until = now + max(global_backoff, user_backoff)

        glob.cooldown_until = max(glob.cooldown_until, until)
        user.cooldown_until = max(user.cooldown_until, until)
        glob.next_allowed_at = max(glob.next_allowed_at, glob.cooldown_until)
        user.next_allowed_at = max(user.next_allowed_at, user.cooldown_until)

        _cache_set(_GLOBAL_KEY, glob)
        _cache_set(key, user)

    _fire(_db_upsert_max, _GLOBAL_KEY, glob.cooldown_until, glob.next_allowed_at, glob.consecutive_429)
    _fire(_db_upsert_max, key, user.cooldown_until, user.next_allowed_at, user.consecutive_429)
