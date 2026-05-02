-- TrailSnap user system bootstrap

create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  display_name text,
  avatar_url text,
  tier text not null default 'free' check (tier in ('free', 'pro')),
  stripe_customer_id text,
  stripe_subscription_id text,
  subscription_status text,
  subscription_end_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users read own profile"
  on public.profiles
  for select
  using (auth.uid() = id);

create policy "Users update own profile"
  on public.profiles
  for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and tier = (select p.tier from public.profiles p where p.id = auth.uid())
  );

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    coalesce(new.raw_user_meta_data->>'avatar_url', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table if not exists public.saved_activities (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  filename text not null,
  sport_type text not null,
  summary jsonb not null,
  geojson jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_saved_activities_user
  on public.saved_activities (user_id, created_at desc);

alter table public.saved_activities enable row level security;

create policy "Users read own saved activities"
  on public.saved_activities
  for select
  using (auth.uid() = user_id);

create policy "Users insert own saved activities"
  on public.saved_activities
  for insert
  with check (auth.uid() = user_id);

create policy "Users delete own saved activities"
  on public.saved_activities
  for delete
  using (auth.uid() = user_id);

create or replace function public.enforce_activity_limit()
returns trigger as $$
declare
  user_tier text;
  activity_count int;
begin
  select tier into user_tier from public.profiles where id = new.user_id;

  if user_tier = 'free' then
    select count(*) into activity_count
    from public.saved_activities
    where user_id = new.user_id;

    if activity_count >= 5 then
      delete from public.saved_activities
      where id = (
        select id from public.saved_activities
        where user_id = new.user_id
        order by created_at asc
        limit 1
      );
    end if;
  end if;

  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists before_activity_insert on public.saved_activities;
create trigger before_activity_insert
  before insert on public.saved_activities
  for each row execute procedure public.enforce_activity_limit();
