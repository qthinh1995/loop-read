create table private.throttle_events (
  id bigint generated always as identity primary key,
  bucket text not null check (bucket in ('sign_in_email', 'sign_in_ip', 'key_check')),
  subject_hash text not null check (length(subject_hash) > 0),
  created_at timestamptz not null default now()
);

create index throttle_events_lookup_idx
  on private.throttle_events (bucket, subject_hash, created_at);
create index throttle_events_created_at_idx on private.throttle_events (created_at);

alter table private.throttle_events enable row level security;
revoke all on private.throttle_events from public, anon, authenticated;

create function public.check_throttle(p_bucket text, p_subject_hash text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_limit integer;
  v_window interval;
begin
  case p_bucket
    when 'sign_in_email' then v_limit := 5; v_window := interval '15 minutes';
    when 'sign_in_ip' then v_limit := 20; v_window := interval '15 minutes';
    when 'key_check' then v_limit := 5; v_window := interval '10 minutes';
    else raise exception 'unknown throttle bucket' using errcode = '22023';
  end case;

  -- Blocked for a full window after the event that reached the limit.
  return exists (
    select 1
    from private.throttle_events trigger_event
    where trigger_event.bucket = p_bucket
      and trigger_event.subject_hash = p_subject_hash
      and trigger_event.created_at > now() - v_window
      and (
        select count(*)
        from private.throttle_events e
        where e.bucket = p_bucket
          and e.subject_hash = p_subject_hash
          and e.created_at > trigger_event.created_at - v_window
          and e.created_at <= trigger_event.created_at
      ) >= v_limit
  );
end;
$$;

create function public.record_throttle_event(p_bucket text, p_subject_hash text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from private.throttle_events where created_at < now() - interval '1 day';
  insert into private.throttle_events (bucket, subject_hash) values (p_bucket, p_subject_hash);
end;
$$;

create function public.clear_throttle(p_bucket text, p_subject_hash text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.throttle_events where bucket = p_bucket and subject_hash = p_subject_hash;
$$;

revoke execute on function public.check_throttle(text, text) from public, anon, authenticated;
revoke execute on function public.record_throttle_event(text, text) from public, anon, authenticated;
revoke execute on function public.clear_throttle(text, text) from public, anon, authenticated;
grant execute on function public.check_throttle(text, text) to service_role;
grant execute on function public.record_throttle_event(text, text) to service_role;
grant execute on function public.clear_throttle(text, text) to service_role;
