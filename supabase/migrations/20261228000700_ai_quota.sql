create table private.ai_quota_settings (
  id boolean primary key default true check (id),
  user_daily_limit integer not null default 5 check (user_daily_limit >= 0),
  platform_daily_limit integer not null default 500 check (platform_daily_limit >= 0)
);
insert into private.ai_quota_settings (id) values (true);

create table public.ai_usage_daily (
  user_id uuid not null references auth.users (id) on delete cascade,
  quota_day date not null,
  used integer not null default 0 check (used >= 0),
  primary key (user_id, quota_day)
);

create table private.ai_platform_usage_daily (
  quota_day date primary key,
  used integer not null default 0 check (used >= 0)
);

create table private.ai_reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  quota_day date not null,
  action text not null check (length(action) between 1 and 100),
  origin text not null check (origin in ('user', 'automatic')),
  expires_at timestamptz not null default now() + interval '5 minutes'
);
create index ai_reservations_day_user_idx on private.ai_reservations (quota_day, user_id);
create index ai_reservations_user_idx on private.ai_reservations (user_id);

alter table private.ai_quota_settings enable row level security;
alter table private.ai_platform_usage_daily enable row level security;
alter table private.ai_reservations enable row level security;
alter table public.ai_usage_daily enable row level security;

revoke all on private.ai_quota_settings, private.ai_platform_usage_daily, private.ai_reservations
  from public, anon, authenticated;
revoke all on public.ai_usage_daily from public, anon, authenticated;
grant select on public.ai_usage_daily to authenticated;
grant all on public.ai_usage_daily to service_role;

create policy "Learners read their own usage"
  on public.ai_usage_daily for select to authenticated
  using ((select auth.uid()) = user_id);
