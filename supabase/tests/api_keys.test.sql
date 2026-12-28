begin;
select plan(12);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'key@pgtap.test');

set local role service_role;
select isnt(
  public.put_api_key('00000000-0000-0000-0000-0000000000c1', '\x0102', decode(repeat('00', 12), 'hex'), decode(repeat('00', 16), 'hex'), 1::smallint, 'active'),
  null, 'service role stores a key'
);
select is((select status::text from public.get_api_key('00000000-0000-0000-0000-0000000000c1')), 'active', 'service role reads the key');
select is(public.set_api_key_status('00000000-0000-0000-0000-0000000000c1', gen_random_uuid(), 'invalid'), false, 'stale key_id is ignored');
select throws_ok(
  $$select public.put_api_key('00000000-0000-0000-0000-0000000000c1', '\x0102', '\x00', decode(repeat('00', 16), 'hex'), 1::smallint, 'active')$$,
  '23514', null, 'nonce length is enforced'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select throws_ok($$select * from private.user_api_keys$$, '42501', null, 'learners cannot read the key table');
select throws_ok($$select public.get_api_key('00000000-0000-0000-0000-0000000000c1')$$, '42501', null, 'get_api_key is denied');
select throws_ok($$select public.put_api_key('00000000-0000-0000-0000-0000000000c1', '\x01', '\x01', '\x01', 1::smallint, 'active')$$, '42501', null, 'put_api_key is denied');
select throws_ok($$select public.set_api_key_status('00000000-0000-0000-0000-0000000000c1', gen_random_uuid(), 'active')$$, '42501', null, 'set_api_key_status is denied');
select throws_ok($$select public.delete_api_key('00000000-0000-0000-0000-0000000000c1')$$, '42501', null, 'delete_api_key is denied');
select throws_ok($$select public.check_throttle('key_check', 'x')$$, '42501', null, 'throttle functions are denied');

set local role anon;
select throws_ok($$select public.get_api_key('00000000-0000-0000-0000-0000000000c1')$$, '42501', null, 'anon cannot read keys');

set local role service_role;
select public.delete_api_key('00000000-0000-0000-0000-0000000000c1');
select is((select count(*)::int from public.get_api_key('00000000-0000-0000-0000-0000000000c1')), 0, 'service role deletes the key');

select * from finish();
rollback;
