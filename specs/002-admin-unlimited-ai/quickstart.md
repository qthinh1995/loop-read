# Quickstart: Admin Accounts with Unlimited AI Usage

## Prerequisites

The [base feature](../001-auth-onboarding-ai-settings/quickstart.md) is set up and running locally.

## Setup

```bash
npx supabase start
npx supabase migration up
npm run dev
```

Create and confirm a test account, then grant admin status in the local Supabase Studio SQL editor:

```sql
select private.grant_admin('admin@example.com');
```

Revoke it with:

```sql
select private.revoke_admin('admin@example.com');
```

## Automated Checks

```bash
npm run typecheck
npm run lint
npm test
npm run test:integration
npx supabase test db
npm run test:e2e
```

## Validation Scenarios

1. **Unlimited usage**: 50 simulated master-key actions for an admin all succeed, and Settings shows `50 AI actions used today (unlimited)`.
2. **Platform limit**: With the platform limit reached, an admin action succeeds while a learner action returns `platform_limit`. The platform usage count does not change.
3. **Fallback**: An admin whose personal key returns 429 completes the action on the master key.
4. **Invalid key**: An admin with an `invalid` personal key receives `invalid_personal_key`.
5. **Revocation**: After revoking an admin who used 6 actions today, the next action returns `user_limit`.
6. **Grant rules**: Granting an unconfirmed or unknown email fails. A newly created account is a Learner.
7. **Protection**: `anon`, `authenticated`, and `service_role` cannot read or write `private.admin_users` or call the grant and revoke functions.
8. **Isolation**: An admin cannot read another learner's profile or usage.

See [contracts/admin-role.md](./contracts/admin-role.md) and [data-model.md](./data-model.md).
