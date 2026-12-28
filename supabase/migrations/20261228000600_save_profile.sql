create function public.save_profile(
  p_target_level public.cefr_level,
  p_native_language text,
  p_topics text[]
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_topics text[];
  v_profile public.profiles;
begin
  if v_user_id is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_target_level is null then
    raise exception 'target level is required' using errcode = '22023';
  end if;

  select coalesce(array_agg(distinct t), '{}') into v_topics
  from unnest(coalesce(p_topics, '{}')) as t;

  if cardinality(v_topics) = 0 then
    raise exception 'at least one topic is required' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.native_languages l
    where l.code = p_native_language and l.is_active
  ) then
    raise exception 'invalid native language' using errcode = '22023';
  end if;

  if (
    select count(*) from public.topics t
    where t.code = any (v_topics) and t.is_active
  ) <> cardinality(v_topics) then
    raise exception 'invalid topic' using errcode = '22023';
  end if;

  insert into public.profiles (user_id, target_level, native_language)
  values (v_user_id, p_target_level, p_native_language)
  on conflict (user_id) do update
    set target_level = excluded.target_level,
        native_language = excluded.native_language,
        updated_at = now()
  returning * into v_profile;

  delete from public.profile_topics where user_id = v_user_id;
  insert into public.profile_topics (user_id, topic_code)
  select v_user_id, t from unnest(v_topics) as t;

  return v_profile;
end;
$$;

revoke execute on function public.save_profile(public.cefr_level, text, text[]) from public, anon;
grant execute on function public.save_profile(public.cefr_level, text, text[]) to authenticated;
