-- Persistent Garmin rate-limiter state shared across all service instances.
-- key = '__global__' for the global bucket, or '<provider>:<user_id>' for per-user.
create table if not exists public.garmin_rate_limit_state (
  key text primary key,
  cooldown_until double precision not null default 0,
  next_allowed_at double precision not null default 0,
  consecutive_429 integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Only service role can read/write; no user-facing RLS needed.
alter table public.garmin_rate_limit_state enable row level security;

-- Auto-clean rows that have been fully cooled down for >1 hour (housekeeping).
create index if not exists idx_garmin_rate_limit_updated
  on public.garmin_rate_limit_state (updated_at);

-- Atomic MAX-merge upsert used by multiple service instances writing concurrently.
-- Each instance only ever moves the cooldown *forward*, never backward.
create or replace function public.upsert_garmin_rate_limit_max(
  p_key text,
  p_cooldown_until double precision,
  p_next_allowed_at double precision,
  p_consecutive_429 integer
) returns void
language plpgsql
security definer
as $$
begin
  insert into public.garmin_rate_limit_state
    (key, cooldown_until, next_allowed_at, consecutive_429, updated_at)
  values
    (p_key, p_cooldown_until, p_next_allowed_at, p_consecutive_429, now())
  on conflict (key) do update set
    cooldown_until   = greatest(garmin_rate_limit_state.cooldown_until,   excluded.cooldown_until),
    next_allowed_at  = greatest(garmin_rate_limit_state.next_allowed_at,  excluded.next_allowed_at),
    consecutive_429  = greatest(garmin_rate_limit_state.consecutive_429,  excluded.consecutive_429),
    updated_at       = now();
end;
$$;
