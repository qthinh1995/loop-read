begin;
select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'qa@pgtap.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'qb@pgtap.test');

delete from private.ai_reservations;
delete from private.ai_platform_usage_daily;
update private.ai_quota_settings set user_daily_limit = 5, platform_daily_limit = 500;

select throws_ok(
  $$insert into private.ai_quota_settings (id) values (false)$$, '23514', null, 'quota settings is a single row'
);

set local role service_role;
select lives_ok(
  $$select public.commit_free_action((select reservation_id from public.reserve_free_action('00000000-0000-0000-0000-0000000000a1', 'test', 'user')))$$,
  'service role reserves and commits'
);
select is((select used from public.get_usage('00000000-0000-0000-0000-0000000000a1')), 1, 'usage is counted');
select is((select used from public.get_usage('00000000-0000-0000-0000-0000000000b1')), 0, 'missing usage is zero');
select throws_ok(
  $$select public.reserve_free_action('00000000-0000-0000-0000-0000000000a1', 'test', 'other')$$,
  '23514', null, 'unknown origins are rejected'
);
reset role;

select is(
  (select used from private.ai_platform_usage_daily where quota_day = (now() at time zone 'utc')::date),
  1, 'platform usage is counted'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is((select count(*)::int from public.ai_usage_daily), 0, 'other learners cannot read usage');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is((select used from public.ai_usage_daily), 1, 'learners read their own usage');
select throws_ok($$update public.ai_usage_daily set used = 0$$, '42501', null, 'learners cannot write usage');
select throws_ok($$select public.reserve_free_action('00000000-0000-0000-0000-0000000000a1', 'x', 'user')$$, '42501', null, 'reserve is denied');
select throws_ok($$select public.commit_free_action(gen_random_uuid())$$, '42501', null, 'commit is denied');
select throws_ok($$select public.release_free_action(gen_random_uuid())$$, '42501', null, 'release is denied');
select throws_ok($$select public.get_usage('00000000-0000-0000-0000-0000000000a1')$$, '42501', null, 'get_usage is denied');
set local role anon;
select throws_ok($$select public.reserve_free_action('00000000-0000-0000-0000-0000000000a1', 'x', 'user')$$, '42501', null, 'anon cannot reserve');

select * from finish();
rollback;
