# Data Model: Admin Accounts with Unlimited AI Usage

Changes to the [base data model](../001-auth-onboarding-ai-settings/data-model.md).

## Admin Membership (`private.admin_users`)

| Field | Type | Rules |
|-------|------|-------|
| `user_id` | uuid | Primary key, references `auth.users.id`, cascade delete |
| `granted_at` | timestamptz | Default now |

- An account with a row is Admin; every other account is Learner.
- `grant_admin` rejects unknown emails and accounts whose `email_confirmed_at` is null.
- No privileges for `anon`, `authenticated`, or `service_role`. Only the database owner and owner-privileged functions access it.

**State transitions**

| From | Event | To |
|------|-------|----|
| none | Account created | Learner |
| Learner (confirmed) | `grant_admin` | Admin |
| Admin | `revoke_admin` | Learner |
| Admin | `grant_admin` | Admin (no change) |
| Learner | `revoke_admin` | Learner (no change) |

## Free Action Reservation (`private.ai_reservations`)

| New field | Type | Rules |
|-----------|------|-------|
| `exempt` | boolean | Default `false`; fixed when the reservation is created |

| Reservation | Limit checks | On commit |
|-------------|--------------|-----------|
| `exempt = false` | User and platform limits | `ai_usage_daily.used` +1 and `ai_platform_usage_daily.used` +1 |
| `exempt = true` | None | `ai_usage_daily.used` +1 only |

Exempt reservations are excluded from the platform's active reservation count. They are included in the account's own count, so after revocation in-flight admin actions still count toward that account's limit.

## Daily AI Usage (`public.ai_usage_daily`)

Unchanged. For admins, `used` may exceed `user_daily_limit`.
