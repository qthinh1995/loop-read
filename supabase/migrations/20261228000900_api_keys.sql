create type public.api_key_status as enum ('active', 'invalid', 'quota_exceeded');

create table private.user_api_keys (
  user_id uuid primary key references auth.users (id) on delete cascade,
  key_id uuid not null default gen_random_uuid(),
  ciphertext bytea not null check (octet_length(ciphertext) between 1 and 1024),
  nonce bytea not null check (octet_length(nonce) = 12),
  auth_tag bytea not null check (octet_length(auth_tag) = 16),
  key_version smallint not null default 1 check (key_version > 0),
  status public.api_key_status not null,
  checked_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table private.user_api_keys enable row level security;
revoke all on private.user_api_keys from public, anon, authenticated;

create function public.get_api_key(p_user_id uuid)
returns table (
  user_id uuid,
  key_id uuid,
  ciphertext bytea,
  nonce bytea,
  auth_tag bytea,
  key_version smallint,
  status public.api_key_status,
  checked_at timestamptz,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select k.user_id, k.key_id, k.ciphertext, k.nonce, k.auth_tag, k.key_version, k.status, k.checked_at, k.created_at
  from private.user_api_keys k
  where k.user_id = p_user_id;
$$;

create function public.put_api_key(
  p_user_id uuid,
  p_ciphertext bytea,
  p_nonce bytea,
  p_auth_tag bytea,
  p_key_version smallint,
  p_status public.api_key_status
)
returns uuid
language sql
security definer
set search_path = ''
as $$
  insert into private.user_api_keys (user_id, ciphertext, nonce, auth_tag, key_version, status)
  values (p_user_id, p_ciphertext, p_nonce, p_auth_tag, p_key_version, p_status)
  on conflict (user_id) do update
    set key_id = gen_random_uuid(),
        ciphertext = excluded.ciphertext,
        nonce = excluded.nonce,
        auth_tag = excluded.auth_tag,
        key_version = excluded.key_version,
        status = excluded.status,
        checked_at = now(),
        created_at = now()
  returning key_id;
$$;

create function public.set_api_key_status(p_user_id uuid, p_key_id uuid, p_status public.api_key_status)
returns boolean
language sql
security definer
set search_path = ''
as $$
  with updated as (
    update private.user_api_keys k
    set status = p_status, checked_at = now()
    where k.user_id = p_user_id and k.key_id = p_key_id and k.status <> 'invalid'
    returning 1
  )
  select exists (select 1 from updated);
$$;

create function public.delete_api_key(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.user_api_keys where user_id = p_user_id;
$$;

revoke execute on function public.get_api_key(uuid) from public, anon, authenticated;
revoke execute on function public.put_api_key(uuid, bytea, bytea, bytea, smallint, public.api_key_status) from public, anon, authenticated;
revoke execute on function public.set_api_key_status(uuid, uuid, public.api_key_status) from public, anon, authenticated;
revoke execute on function public.delete_api_key(uuid) from public, anon, authenticated;
grant execute on function public.get_api_key(uuid) to service_role;
grant execute on function public.put_api_key(uuid, bytea, bytea, bytea, smallint, public.api_key_status) to service_role;
grant execute on function public.set_api_key_status(uuid, uuid, public.api_key_status) to service_role;
grant execute on function public.delete_api_key(uuid) to service_role;
