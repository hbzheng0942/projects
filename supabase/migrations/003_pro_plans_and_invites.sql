-- Pro pricing tiers + invite-trial system

alter table public.profiles
  add column if not exists subscription_plan text not null default 'free'
    check (subscription_plan in ('free', 'monthly', 'annual', 'lifetime', 'invite_trial')),
  add column if not exists invite_trial_code text,
  add column if not exists invite_trial_used_at timestamptz;

update public.profiles
set subscription_plan = case
  when tier = 'pro' and coalesce(subscription_end_at, now()) > now() then coalesce(nullif(subscription_plan, 'free'), 'annual')
  when tier = 'pro' and subscription_end_at is null then coalesce(nullif(subscription_plan, 'free'), 'lifetime')
  else 'free'
end
where subscription_plan is null or subscription_plan = '';

alter table public.billing_orders
  drop constraint if exists billing_orders_plan_cycle_check;

alter table public.billing_orders
  add constraint billing_orders_plan_cycle_check
  check (plan_cycle in ('monthly','annual','lifetime'));

create table if not exists public.invite_codes (
  id bigserial primary key,
  code text not null unique,
  trial_hours int not null default 168 check (trial_hours > 0 and trial_hours <= 720),
  valid_from timestamptz not null default now(),
  valid_until timestamptz not null,
  max_uses int,
  used_count int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.invite_code_claims (
  id bigserial primary key,
  code_id bigint not null references public.invite_codes(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete cascade,
  code text not null,
  trial_start_at timestamptz not null,
  trial_end_at timestamptz not null,
  claimed_at timestamptz not null default now(),
  unique (user_id),
  unique (code_id, user_id)
);

create index if not exists idx_invite_codes_code
  on public.invite_codes (code);

create index if not exists idx_invite_claims_user
  on public.invite_code_claims (user_id, claimed_at desc);

alter table public.invite_codes enable row level security;
alter table public.invite_code_claims enable row level security;

-- Keep invite code internals server-only; users can only inspect their own claim history.
drop policy if exists "Users read own invite claims" on public.invite_code_claims;

create policy "Users read own invite claims"
  on public.invite_code_claims
  for select
  using (auth.uid() = user_id);

create or replace function public.refresh_my_membership()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_now timestamptz := now();
  v_profile public.profiles%rowtype;
  v_is_active boolean;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select *
  into v_profile
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'profile_not_found');
  end if;

  v_is_active := (
    v_profile.subscription_plan = 'lifetime'
    or (v_profile.subscription_end_at is not null and v_profile.subscription_end_at > v_now)
  );

  if v_profile.tier = 'pro' and not v_is_active then
    update public.profiles
    set
      tier = 'free',
      subscription_status = 'expired',
      subscription_plan = 'free',
      updated_at = v_now
    where id = v_uid;

    return jsonb_build_object('ok', true, 'tier', 'free', 'updated', true);
  end if;

  return jsonb_build_object('ok', true, 'tier', v_profile.tier, 'updated', false);
end;
$$;

create or replace function public.apply_invite_code_for_user(
  p_user_id uuid,
  p_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_now timestamptz := now();
  v_code public.invite_codes%rowtype;
  v_profile public.profiles%rowtype;
  v_trial_start timestamptz;
  v_trial_end timestamptz;
begin
  if p_user_id is null then
    return jsonb_build_object('ok', false, 'error', 'missing_user');
  end if;

  if p_code is null or btrim(p_code) = '' then
    return jsonb_build_object('ok', false, 'error', 'missing_code');
  end if;

  select *
  into v_profile
  from public.profiles
  where id = p_user_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'profile_not_found');
  end if;

  if v_profile.subscription_plan = 'lifetime' then
    return jsonb_build_object('ok', false, 'error', 'already_lifetime');
  end if;

  if v_profile.invite_trial_used_at is not null then
    return jsonb_build_object('ok', false, 'error', 'invite_already_used');
  end if;

  select *
  into v_code
  from public.invite_codes
  where upper(code) = upper(btrim(p_code))
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'invalid_code');
  end if;

  if not v_code.is_active then
    return jsonb_build_object('ok', false, 'error', 'code_inactive');
  end if;

  if v_now < v_code.valid_from or v_now > v_code.valid_until then
    return jsonb_build_object('ok', false, 'error', 'code_expired');
  end if;

  if v_code.max_uses is not null and v_code.used_count >= v_code.max_uses then
    return jsonb_build_object('ok', false, 'error', 'code_exhausted');
  end if;

  if exists (
    select 1
    from public.invite_code_claims
    where user_id = p_user_id
  ) then
    return jsonb_build_object('ok', false, 'error', 'invite_already_used');
  end if;

  v_trial_start := v_now;
  v_trial_end := v_trial_start + make_interval(hours => v_code.trial_hours);

  update public.profiles
  set
    tier = 'pro',
    subscription_status = 'trialing',
    subscription_plan = 'invite_trial',
    subscription_end_at = v_trial_end,
    invite_trial_code = v_code.code,
    invite_trial_used_at = v_now,
    updated_at = v_now
  where id = p_user_id;

  update public.invite_codes
  set
    used_count = used_count + 1,
    updated_at = v_now
  where id = v_code.id;

  insert into public.invite_code_claims (
    code_id,
    user_id,
    code,
    trial_start_at,
    trial_end_at
  )
  values (
    v_code.id,
    p_user_id,
    v_code.code,
    v_trial_start,
    v_trial_end
  );

  return jsonb_build_object(
    'ok', true,
    'trial_start_at', v_trial_start,
    'trial_end_at', v_trial_end,
    'code', v_code.code
  );
end;
$$;

create or replace function public.claim_invite_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  return public.apply_invite_code_for_user(v_uid, p_code);
end;
$$;

grant execute on function public.refresh_my_membership() to authenticated;
grant execute on function public.claim_invite_code(text) to authenticated;

drop trigger if exists on_auth_user_created on auth.users;

create or replace function public.handle_new_user()
returns trigger as $$
declare
  v_invite_code text;
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    coalesce(new.raw_user_meta_data->>'avatar_url', '')
  )
  on conflict (id) do nothing;

  v_invite_code := nullif(btrim(coalesce(new.raw_user_meta_data->>'invite_code', '')), '');

  if v_invite_code is not null then
    perform public.apply_invite_code_for_user(new.id, v_invite_code);
  end if;

  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
