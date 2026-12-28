begin;
select plan(20);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@pgtap.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@pgtap.test');

select is((select count(*)::int from public.topics where is_active), 10, 'ten topics are seeded');
select is((select count(*)::int from public.native_languages where is_active), 11, 'eleven languages are seeded');
select throws_ok(
  $$insert into public.native_languages (code, label, sort_order) values ('en', 'English', 99)$$,
  '23514', null, 'English cannot be a native language'
);

insert into public.topics (code, label, sort_order, is_active) values ('retired', 'Retired', 99, false);
insert into public.native_languages (code, label, sort_order, is_active) values ('xx', 'Retired', 99, false);

-- Learner B saves a profile.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select lives_ok($$select public.save_profile('A2', 'ja', array['music'])$$, 'learner B saves a profile');

-- Learner A.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select lives_ok($$select public.save_profile('B1', 'vi', array['technology','travel'])$$, 'learner A saves a profile');
select is((select count(*)::int from public.profiles), 1, 'learner sees only their own profile');
select is((select count(*)::int from public.profile_topics), 2, 'learner sees only their own topics');
select is((select count(*)::int from public.topics where is_active), 10, 'learner can read topics');

select lives_ok($$select public.save_profile('C1', 'fr', array['cooking'])$$, 'learner updates the profile');
select is((select target_level::text from public.profiles), 'C1', 'level is updated');
select results_eq($$select topic_code from public.profile_topics$$, $$values ('cooking'::text)$$, 'topics are replaced');

select throws_ok($$select public.save_profile('B1', 'vi', array[]::text[])$$, '22023', null, 'empty topics are rejected');
select throws_ok($$select public.save_profile('B1', 'vi', array['retired'])$$, '22023', null, 'inactive topics are rejected');
select throws_ok($$select public.save_profile('B1', 'vi', array['unknown'])$$, '22023', null, 'unknown topics are rejected');
select throws_ok($$select public.save_profile('B1', 'xx', array['music'])$$, '22023', null, 'inactive languages are rejected');
select is((select target_level::text from public.profiles), 'C1', 'rejected saves change nothing');

select throws_ok(
  $$update public.profiles set target_level = 'A1'$$, '42501', null, 'direct profile writes are denied'
);
select throws_ok(
  $$insert into public.profile_topics (user_id, topic_code) values ('00000000-0000-0000-0000-00000000000a', 'music')$$,
  '42501', null, 'direct topic writes are denied'
);
select throws_ok(
  $$insert into public.topics (code, label, sort_order) values ('custom', 'Custom', 1)$$,
  '42501', null, 'learners cannot add topics'
);

set local role anon;
select throws_ok($$select public.save_profile('B1', 'vi', array['music'])$$, '42501', null, 'anon cannot save profiles');

select * from finish();
rollback;
