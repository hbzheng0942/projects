create table if not exists public.provider_accounts (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
  region text,
  encrypted_payload text not null,
  status text not null default 'ready'
    check (status in ('ready', 'auth_required', 'unavailable', 'rate_limited')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider, region)
);

create index if not exists idx_provider_accounts_user_provider
  on public.provider_accounts (user_id, provider);

alter table public.provider_accounts enable row level security;

create policy "Users read own provider accounts"
  on public.provider_accounts
  for select
  using (auth.uid() = user_id);

-- Frontend users should not write encrypted provider payloads directly.
-- Service role writes bypass RLS.

