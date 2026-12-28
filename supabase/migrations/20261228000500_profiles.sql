create type public.cefr_level as enum ('A1', 'A2', 'B1', 'B2', 'C1', 'C2');

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  target_level public.cefr_level not null,
  native_language text not null references public.native_languages (code),
  onboarded_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_native_language_idx on public.profiles (native_language);

create table public.profile_topics (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  topic_code text not null references public.topics (code),
  primary key (user_id, topic_code)
);

create index profile_topics_topic_code_idx on public.profile_topics (topic_code);

alter table public.profiles enable row level security;
alter table public.profile_topics enable row level security;

revoke all on public.profiles, public.profile_topics from public, anon, authenticated;
grant select on public.profiles, public.profile_topics to authenticated;
grant all on public.profiles, public.profile_topics to service_role;

create policy "Learners read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Learners read their own topics"
  on public.profile_topics for select to authenticated
  using ((select auth.uid()) = user_id);
