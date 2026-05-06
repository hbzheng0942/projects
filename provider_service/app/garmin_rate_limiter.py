from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass

from .adapters.common import ProviderError
from .config import settings


@dataclass
class _BucketState:
  next_allowed_at: float = 0.0
  cooldown_until: float = 0.0
  consecutive_429: int = 0


_GLOBAL = _BucketState()
_BY_KEY: dict[str, _BucketState] = {}
_LOCK = asyncio.Lock()


def is_garmin_provider(provider: str) -> bool:
  return provider in ("garmin_cn", "garmin_global")


def _get_key(user_id: str, provider: str) -> str:
  return f"{provider}:{user_id}"


def _backoff_seconds(consecutive_429: int) -> float:
  exp = max(consecutive_429 - 1, 0)
  return min(
    settings.garmin_cooldown_max_seconds,
    settings.garmin_cooldown_base_seconds * (2 ** exp),
  )


async def acquire_slot(user_id: str, provider: str) -> None:
  key = _get_key(user_id, provider)
  while True:
    async with _LOCK:
      now = time.monotonic()
      user_state = _BY_KEY.get(key)
      if user_state is None:
        user_state = _BucketState()
        _BY_KEY[key] = user_state

      blocked_until = max(_GLOBAL.cooldown_until, user_state.cooldown_until)
      if now < blocked_until:
        wait_seconds = int(blocked_until - now)
        raise ProviderError(
          f"Garmin temporarily cooling down. Retry in ~{wait_seconds}s.",
          "rate_limited",
          retryable=True,
        )

      wait_for = max(
        _GLOBAL.next_allowed_at - now,
        user_state.next_allowed_at - now,
        0.0,
      )
      if wait_for <= 0:
        _GLOBAL.next_allowed_at = now + settings.garmin_global_min_interval_seconds
        user_state.next_allowed_at = now + settings.garmin_user_min_interval_seconds
        return

    await asyncio.sleep(wait_for)


async def note_success(user_id: str, provider: str) -> None:
  key = _get_key(user_id, provider)
  async with _LOCK:
    user_state = _BY_KEY.get(key)
    if user_state is None:
      return
    user_state.consecutive_429 = 0
    user_state.cooldown_until = 0.0
    if _GLOBAL.consecutive_429 > 0:
      _GLOBAL.consecutive_429 -= 1
    if _GLOBAL.consecutive_429 == 0:
      _GLOBAL.cooldown_until = 0.0


async def note_rate_limited(user_id: str, provider: str) -> None:
  key = _get_key(user_id, provider)
  async with _LOCK:
    now = time.monotonic()
    user_state = _BY_KEY.get(key)
    if user_state is None:
      user_state = _BucketState()
      _BY_KEY[key] = user_state

    _GLOBAL.consecutive_429 += 1
    user_state.consecutive_429 += 1

    global_backoff = _backoff_seconds(_GLOBAL.consecutive_429)
    user_backoff = _backoff_seconds(user_state.consecutive_429)
    until = now + max(global_backoff, user_backoff)

    _GLOBAL.cooldown_until = max(_GLOBAL.cooldown_until, until)
    user_state.cooldown_until = max(user_state.cooldown_until, until)
    _GLOBAL.next_allowed_at = max(_GLOBAL.next_allowed_at, _GLOBAL.cooldown_until)
    user_state.next_allowed_at = max(user_state.next_allowed_at, user_state.cooldown_until)
