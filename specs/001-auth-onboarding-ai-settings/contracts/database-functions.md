# Database Functions

## Learner-callable

| Function | Caller | Behavior |
|----------|--------|----------|
| `public.save_profile(p_target_level cefr_level, p_native_language text, p_topics text[])` | `authenticated` | Upserts the caller's profile and replaces topics in one transaction. Rejects empty or inactive topics and inactive languages. |

## Server-only

These live in `public` so the privileged server client can call them, but `EXECUTE` is revoked from `public`, `anon`, and `authenticated` and granted only to `service_role`.

| Function | Returns | Behavior |
|----------|---------|----------|
| `get_api_key(p_user_id uuid)` | Encrypted key row or nothing | Reads `private.user_api_keys` |
| `put_api_key(p_user_id, p_ciphertext, p_nonce, p_auth_tag, p_key_version, p_status)` | `key_id` | Inserts or replaces the row |
| `set_api_key_status(p_user_id, p_key_id, p_status)` | boolean | Updates only if `key_id` still matches |
| `delete_api_key(p_user_id)` | void | Deletes the row |
| `reserve_free_action(p_user_id uuid, p_action text, p_origin text)` | `{ reservation_id, refusal, resets_at }` | Locks platform then user usage rows and reserves one action |
| `commit_free_action(p_reservation_id uuid)` | void | Converts a reservation into usage |
| `release_free_action(p_reservation_id uuid)` | void | Drops a reservation |
| `get_usage(p_user_id uuid)` | `{ used, limit, resets_at }` | Current UTC day's usage |
| `check_throttle(p_bucket text, p_subject_hash text)` | boolean | Whether the subject is currently blocked |
| `record_throttle_event(p_bucket text, p_subject_hash text)` | void | Adds an event and prunes old ones |
| `clear_throttle(p_bucket text, p_subject_hash text)` | void | Clears failures after a successful sign-in |

All functions use a fixed `search_path`. See [data-model.md](../data-model.md) for tables and transitions.
