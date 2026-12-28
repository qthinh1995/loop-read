create table public.topics (
  code text primary key check (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  label text not null check (length(label) > 0),
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table public.native_languages (
  code text primary key check (code ~ '^[a-z]{2}$' and code <> 'en'),
  label text not null check (length(label) > 0),
  sort_order integer not null default 0,
  is_active boolean not null default true
);

alter table public.topics enable row level security;
alter table public.native_languages enable row level security;

revoke all on public.topics, public.native_languages from public, anon, authenticated;
grant select on public.topics, public.native_languages to authenticated;
grant all on public.topics, public.native_languages to service_role;

create policy "Signed-in learners read topics"
  on public.topics for select to authenticated using (true);
create policy "Signed-in learners read native languages"
  on public.native_languages for select to authenticated using (true);
