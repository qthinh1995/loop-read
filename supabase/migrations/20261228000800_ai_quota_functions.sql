-- Every quota mutation locks the platform row first and the user row second.

create function public.reserve_free_action(p_user_id uuid, p_action text, p_origin text)
returns table (reservation_id uuid, refusal text, resets_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_resets_at timestamptz := ((v_day + 1)::timestamp at time zone 'utc');
  v_settings private.ai_quota_settings;
  v_platform_used integer;
  v_user_used integer;
  v_id uuid;
begin
  select * into strict v_settings from private.ai_quota_settings where id;

  insert into private.ai_platform_usage_daily (quota_day) values (v_day) on conflict do nothing;
  select p.used into v_platform_used
  from private.ai_platform_usage_daily p where p.quota_day = v_day for update;

  insert into public.ai_usage_daily (user_id, quota_day) values (p_user_id, v_day) on conflict do nothing;
  select u.used into v_user_used
  from public.ai_usage_daily u where u.user_id = p_user_id and u.quota_day = v_day for update;

  delete from private.ai_reservations r where r.expires_at <= now();

  if v_user_used + (
    select count(*) from private.ai_reservations r
    where r.quota_day = v_day and r.user_id = p_user_id
  ) >= v_settings.user_daily_limit then
    return query select null::uuid, 'user_limit'::text, v_resets_at;
    return;
  end if;

  if v_platform_used + (
    select count(*) from private.ai_reservations r where r.quota_day = v_day
  ) >= v_settings.platform_daily_limit then
    return query select null::uuid, 'platform_limit'::text, v_resets_at;
    return;
  end if;

  insert into private.ai_reservations (user_id, quota_day, action, origin)
  values (p_user_id, v_day, p_action, p_origin)
  returning id into v_id;

  return query select v_id, null::text, v_resets_at;
end;
$$;

create function public.commit_free_action(p_reservation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reservation private.ai_reservations;
begin
  select * into v_reservation from private.ai_reservations r where r.id = p_reservation_id;
  if not found then
    return;
  end if;

  insert into private.ai_platform_usage_daily (quota_day) values (v_reservation.quota_day)
  on conflict do nothing;
  perform 1 from private.ai_platform_usage_daily p
  where p.quota_day = v_reservation.quota_day for update;

  insert into public.ai_usage_daily (user_id, quota_day)
  values (v_reservation.user_id, v_reservation.quota_day) on conflict do nothing;
  perform 1 from public.ai_usage_daily u
  where u.user_id = v_reservation.user_id and u.quota_day = v_reservation.quota_day for update;

  delete from private.ai_reservations r where r.id = p_reservation_id;
  if not found then
    return;
  end if;

  update private.ai_platform_usage_daily p set used = p.used + 1
  where p.quota_day = v_reservation.quota_day;
  update public.ai_usage_daily u set used = u.used + 1
  where u.user_id = v_reservation.user_id and u.quota_day = v_reservation.quota_day;
end;
$$;

create function public.release_free_action(p_reservation_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.ai_reservations where id = p_reservation_id;
$$;

create function public.get_usage(p_user_id uuid)
returns table (used integer, "limit" integer, resets_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with today as (select (now() at time zone 'utc')::date as day)
  select
    coalesce((
      select u.used from public.ai_usage_daily u
      where u.user_id = p_user_id and u.quota_day = today.day
    ), 0),
    s.user_daily_limit,
    ((today.day + 1)::timestamp at time zone 'utc')
  from today cross join private.ai_quota_settings s
  where s.id;
$$;

revoke execute on function public.reserve_free_action(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.commit_free_action(uuid) from public, anon, authenticated;
revoke execute on function public.release_free_action(uuid) from public, anon, authenticated;
revoke execute on function public.get_usage(uuid) from public, anon, authenticated;
grant execute on function public.reserve_free_action(uuid, text, text) to service_role;
grant execute on function public.commit_free_action(uuid) to service_role;
grant execute on function public.release_free_action(uuid) to service_role;
grant execute on function public.get_usage(uuid) to service_role;
