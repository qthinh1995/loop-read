# Data Model: Authentication, Onboarding, and AI Settings

Tables in `public` are reachable through the Supabase Data API under row-level security. Tables in `private` are reachable only by the server's privileged role.

## Account (`auth.users`)

Managed by Supabase Auth.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid | Primary key |
| `email` | text | Unique, valid email format |
| `email_confirmed_at` | timestamptz, nullable | Required before the account can be used |
| `auth.identities` | related rows | Sign-in methods: `email`, `google` |

Password: at least 8 characters, enforced by Supabase Auth and by form validation.

## Learning Profile (`public.profiles`)

| Field | Type | Rules |
|-------|------|-------|
| `user_id` | uuid | Primary key, references `auth.users.id`, cascade delete |
| `target_level` | `cefr_level` | Required; one of `A1`, `A2`, `B1`, `B2`, `C1`, `C2` |
| `native_language` | text | Required; references `native_languages.code` |
| `onboarded_at` | timestamptz | Set on first save |
| `updated_at` | timestamptz | Set on every save |

A profile row exists only after onboarding is completed. The absence of a row means onboarding is incomplete.

**Access**: A learner can read only their own row. Writes go through `save_profile(target_level, native_language, topic_codes)`, which upserts the caller's profile and replaces its topics atomically.

## Profile Topics (`public.profile_topics`)

| Field | Type | Rules |
|-------|------|-------|
| `user_id` | uuid | References `profiles.user_id`, cascade delete |
| `topic_code` | text | References `topics.code` |

Primary key `(user_id, topic_code)`. `save_profile` rejects an empty topic list. A learner can read only their own rows.

## Topic (`public.topics`)

| Field | Type | Rules |
|-------|------|-------|
| `code` | text | Primary key, lowercase slug |
| `label` | text | Display name |
| `sort_order` | integer | Display order |
| `is_active` | boolean | Inactive topics cannot be newly selected |

Read-only for signed-in learners.

## Native Language (`public.native_languages`)

| Field | Type | Rules |
|-------|------|-------|
| `code` | text | Primary key, ISO 639-1; `en` is rejected by a check constraint |
| `label` | text | Display name |
| `sort_order` | integer | Display order |
| `is_active` | boolean | Inactive languages cannot be newly selected |

Read-only for signed-in learners. Seeded with `vi`, `zh`, `ja`, `ko`, `es`, `fr`, `pt`, `id`, `th`, `hi`, `ar`.

## Personal AI Key (`private.user_api_keys`)

| Field | Type | Rules |
|-------|------|-------|
| `user_id` | uuid | Primary key, references `auth.users.id`, cascade delete |
| `key_id` | uuid | New value on every save; guards against stale status updates |
| `ciphertext` | bytea | AES-256-GCM output |
| `nonce` | bytea | 12 random bytes, unique per encryption |
| `auth_tag` | bytea | 16 bytes |
| `key_version` | smallint | Encryption key version, default 1 |
| `status` | `api_key_status` | `active`, `invalid`, `quota_exceeded` |
| `checked_at` | timestamptz | When the status was last determined |
| `created_at` | timestamptz | |

Plaintext input: trimmed, 1 to 256 characters, no whitespace. The client view of this entity is only `{ configured: false }` or `{ configured: true, status }`.

**State transitions**

| From | Event | To |
|------|-------|----|
| none | Save with a completed check | `active`, `invalid`, or `quota_exceeded` |
| any | Save replacement with a completed check | New status, new `key_id` |
| any | Save with a check that cannot complete | Unchanged |
| `active` | AI action returns 429 | `quota_exceeded` |
| `quota_exceeded` | AI action succeeds | `active` |
| `active`, `quota_exceeded` | AI action reports an invalid key | `invalid` |
| `invalid` | Any AI action | Stays `invalid` until replaced or removed |
| any | Remove | none (row deleted) |

## AI Quota Settings (`private.ai_quota_settings`)

Single row.

| Field | Type | Rules |
|-------|------|-------|
| `id` | boolean | Primary key, always `true` |
| `user_daily_limit` | integer | Default 5, at least 0 |
| `platform_daily_limit` | integer | Default 500, at least 0 |

## Daily AI Usage (`public.ai_usage_daily`)

| Field | Type | Rules |
|-------|------|-------|
| `user_id` | uuid | References `auth.users.id`, cascade delete |
| `quota_day` | date | UTC date |
| `used` | integer | Completed free actions, at least 0 |

Primary key `(user_id, quota_day)`. A learner can read only their own rows; only quota functions write them. A missing row means zero usage.

## Platform Daily AI Usage (`private.ai_platform_usage_daily`)

| Field | Type | Rules |
|-------|------|-------|
| `quota_day` | date | Primary key, UTC date |
| `used` | integer | Completed free actions across all learners, at least 0 |

## Free Action Reservation (`private.ai_reservations`)

| Field | Type | Rules |
|-------|------|-------|
| `id` | uuid | Primary key |
| `user_id` | uuid | References `auth.users.id`, cascade delete |
| `quota_day` | date | Day on which the reservation was made |
| `action` | text | Name of the calling feature action |
| `origin` | text | `user` or `automatic` |
| `expires_at` | timestamptz | 5 minutes after creation |

**State transitions**

| From | Event | To |
|------|-------|----|
| none | `reserve_free_action` within both limits | reserved |
| none | `reserve_free_action` at either limit | refused (`user_limit` or `platform_limit`) |
| reserved | `commit_free_action` | committed: `used` +1 on both usage rows, reservation deleted |
| reserved | `release_free_action` | released: reservation deleted |
| reserved | `expires_at` passes | expired: ignored by limit checks and cleaned up |

A reservation is allowed only when `used + active reservations` is below both limits. Commit and release are idempotent. A commit counts toward the reservation's `quota_day`.

## Throttle Counters (`private.throttle_events`)

| Field | Type | Rules |
|-------|------|-------|
| `id` | bigint | Primary key |
| `bucket` | text | `sign_in_email`, `sign_in_ip`, `key_check` |
| `subject_hash` | text | HMAC-SHA256 of the email, IP, or account ID |
| `created_at` | timestamptz | |

Limits: 5 failed sign-ins per email and 20 per IP in 15 minutes; 5 key checks per account in 10 minutes. Events older than one day are deleted opportunistically.
