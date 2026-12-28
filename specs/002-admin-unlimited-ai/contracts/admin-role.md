# Admin Role Contracts

Changes to the base [database functions](../../001-auth-onboarding-ai-settings/contracts/database-functions.md) and [server actions](../../001-auth-onboarding-ai-settings/contracts/server-actions.md).

## Owner-only functions

| Function | Returns | Behavior |
|----------|---------|----------|
| `private.grant_admin(p_email text)` | `user_id` | Adds the confirmed account with that email, matched case-insensitively. Raises an error if the account is missing or unconfirmed. |
| `private.revoke_admin(p_email text)` | boolean | Removes the membership and reports whether one existed. |

`EXECUTE` is revoked from `public`, `anon`, `authenticated`, and `service_role`.

## Updated server-only functions

| Function | Change |
|----------|--------|
| `reserve_free_action` | Also returns `exempt`. Admins always receive a reservation. Runs with owner privileges so it can read `private.admin_users`. |
| `commit_free_action` | Skips platform usage for exempt reservations. |
| `get_usage` | Also returns `unlimited`. |

## Usage view

```ts
type UsageView = {
  used: number;
  limit: number;
  unlimited: boolean;
  resetsAt: string;
};
```

| `unlimited` | Settings text |
|-------------|---------------|
| `false` | `"{used}/{limit} free AI actions used today"` |
| `true` | `"{used} AI actions used today (unlimited)"` |

## AI action runner

The `runAiAction` interface is unchanged. Admin master-key actions still report `source: "free"`. The runner logs the `exempt` flag returned by the reservation.
