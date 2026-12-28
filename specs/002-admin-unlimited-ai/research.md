# Research: Admin Accounts with Unlimited AI Usage

This design extends [001-auth-onboarding-ai-settings](../001-auth-onboarding-ai-settings/plan.md).

## R1. Where the role is stored

- **Decision**: A `private.admin_users` table. An account is Admin when it has a row there and Learner otherwise.
- **Rationale**: New accounts are Learners by default, and the table is invisible to the Data API. Keeping it separate from `profiles` means profile saves can never touch the role.
- **Alternatives considered**: A role column on `profiles` (profiles do not exist before onboarding, and a column grant mistake would expose it); `user_metadata` (writable by the user); `app_metadata` in the JWT (stale until the token refreshes, and writable by the app's secret key).

## R2. Granting and revoking

- **Decision**: Two functions in the `private` schema, `grant_admin(email)` and `revoke_admin(email)`, executable only by the database owner. The product owner runs them in the Supabase SQL editor. The application's `service_role` cannot execute them or write to `admin_users`.
- **Rationale**: Satisfies FR-002 and FR-003 even if the application's server key leaks.
- **Testing**: Integration tests grant admin status through a direct owner connection to the local database.
- **Alternatives considered**: An admin CLI using the secret key (gives the app write access to roles); an in-app admin screen (out of scope).

## R3. Applying the exemption

- **Decision**: `reserve_free_action` reads `admin_users` inside the same transaction. For an admin it skips both limit checks and creates a reservation marked `exempt`. `commit_free_action` increments the account's usage and skips the platform usage for exempt reservations.
- **Rationale**: The role is current for every action, and the AI runner and its callers need no changes. If the lookup fails, the reservation fails and no master-key call is made.
- **Alternatives considered**: Checking the role in application code (adds a second code path and a race between check and reservation).

## R4. Usage after revocation

- **Decision**: Admin usage is stored in the same `ai_usage_daily.used` counter. After revocation, the next reservation compares that counter with the learner limit.
- **Rationale**: Meets FR-012 without migrating any data.
- **Alternatives considered**: A separate admin counter (would need to be merged on revocation).

## R5. Settings display

- **Decision**: `get_usage` also returns `unlimited`. Settings renders `"X AI actions used today (unlimited)"` when it is true.
- **Rationale**: One query supplies everything the counter needs, and the client learns only its own status.
- **Alternatives considered**: A separate role query (extra round trip).

## R6. Observability

- **Decision**: Add an `exempt` boolean to the AI runner's allowlisted log fields.
- **Rationale**: Lets the product owner see how much master-key usage comes from admins.
- **Alternatives considered**: No distinction (hides unbounded usage).
