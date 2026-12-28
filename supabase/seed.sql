-- Local development only. Sign in as learner@example.com / loopread-dev
do $$
declare
  v_user_id uuid := '11111111-1111-4111-8111-111111111111';
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', v_user_id, 'authenticated', 'authenticated',
    'learner@example.com', extensions.crypt('loopread-dev', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(),
    '', '', '', ''
  ) on conflict (id) do nothing;

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), v_user_id, v_user_id::text,
    jsonb_build_object('sub', v_user_id::text, 'email', 'learner@example.com', 'email_verified', true),
    'email', now(), now(), now()
  ) on conflict do nothing;

  insert into public.profiles (user_id, target_level, native_language)
  values (v_user_id, 'B1', 'vi') on conflict do nothing;

  insert into public.profile_topics (user_id, topic_code)
  values (v_user_id, 'technology'), (v_user_id, 'travel') on conflict do nothing;
end;
$$;
