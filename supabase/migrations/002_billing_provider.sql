-- Billing provider abstraction for Stripe/Z-Pay

alter table public.profiles
  add column if not exists billing_provider text,
  add column if not exists billing_customer_id text,
  add column if not exists billing_subscription_id text;

create table if not exists public.billing_orders (
  id bigserial primary key,
  provider text not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  out_trade_no text not null unique,
  provider_trade_no text,
  amount numeric(10,2) not null,
  currency text not null default 'CNY',
  plan_cycle text not null check (plan_cycle in ('monthly','annual')),
  status text not null default 'pending' check (status in ('pending','paid','failed','refunded')),
  payload jsonb not null default '{}'::jsonb,
  notify_payload jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_billing_orders_user_created
  on public.billing_orders (user_id, created_at desc);

alter table public.billing_orders enable row level security;

create policy "Users read own billing orders"
  on public.billing_orders
  for select
  using (auth.uid() = user_id);
