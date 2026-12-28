# Tasks: Admin Accounts with Unlimited AI Usage

**Input**: Design documents from `/specs/002-admin-unlimited-ai/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md, and a completed `001-auth-onboarding-ai-settings` implementation

**Tests**: Included because the constitution's quality gates require automated tests and plan.md defines the test suites.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1 to US3)
- Paths are relative to the repository root

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm prerequisites

- [ ] T001 Record the project owner's approval of the principle IV exception in `specs/002-admin-unlimited-ai/plan.md`
- [ ] T002 Verify the base feature's checks pass using `specs/001-auth-onboarding-ai-settings/quickstart.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Admin membership storage shared by all stories

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T003 Create `private.admin_users` with all client and service privileges revoked in `supabase/migrations/20261228010100_admin_users.sql`, following data-model.md `AdminMembership.user_id` and `AdminMembership.granted_at`
- [ ] T004 Add test helpers that grant and revoke admin status over a direct owner connection in `tests/integration/admin-helpers.ts`

**Checkpoint**: Foundation ready.

---

## Phase 3: User Story 1 - Use AI Features Without a Daily Limit (Priority: P1) 🎯 MVP

**Goal**: Admin AI actions bypass the per-learner and platform-wide daily limits.

**Independent Test**: Run more AI actions for an admin than the daily allowance permits and confirm each completes.

### Tests for User Story 1

- [ ] T005 [P] [US1] Test unlimited admin usage, platform exclusion, fallback, automatic origin, and concurrency in `tests/integration/admin-quota.test.ts`
- [ ] T006 [P] [US1] Test exempt reservation and commit behavior in `supabase/tests/admin_quota.test.sql`

### Implementation for User Story 1

- [ ] T007 [US1] Add the exemption flag in `supabase/migrations/20261228010200_exempt_reservations.sql`, following data-model.md `FreeActionReservation.exempt`
- [ ] T008 [US1] Update `reserve_free_action` and `commit_free_action` per contracts/admin-role.md in `supabase/migrations/20261228010300_admin_quota_functions.sql`
- [ ] T009 [US1] Return the `exempt` flag from reservations in `src/lib/ai/quota.ts`
- [ ] T010 [P] [US1] Allow the `exempt` log field in `src/lib/logger.ts`
- [ ] T011 [US1] Log the `exempt` flag for master-key actions in `src/lib/ai/run-ai-action.ts`

**Checkpoint**: User Story 1 is functional and independently testable.

---

## Phase 4: User Story 2 - Grant and Revoke Admin Status Securely (Priority: P1)

**Goal**: Only the product owner can grant or revoke admin status.

**Independent Test**: Grant admin status, confirm unlimited usage, revoke it, and confirm normal limits apply again.

### Tests for User Story 2

- [ ] T012 [P] [US2] Test grant rules, revoked privileges, and admin data isolation in `supabase/tests/admin_role.test.sql`
- [ ] T013 [P] [US2] Test that granting and revoking take effect on the next action in `tests/integration/admin-role.test.ts`

### Implementation for User Story 2

- [ ] T014 [US2] Add owner-only `private.grant_admin` and `private.revoke_admin` in `supabase/migrations/20261228010400_admin_role_functions.sql`, following the confirmed-account rule under data-model.md Admin Membership
- [ ] T015 [US2] Switch the test helpers to the new functions in `tests/integration/admin-helpers.ts`

**Checkpoint**: User Stories 1 and 2 work.

---

## Phase 5: User Story 3 - See Admin Usage in Settings (Priority: P2)

**Goal**: Admins see their unlimited usage count in Settings.

**Independent Test**: Perform AI actions as an admin and check the usage shown in Settings.

### Tests for User Story 3

- [ ] T016 [P] [US3] Test both usage counter formats in `tests/unit/usage-counter.test.tsx`
- [ ] T017 [P] [US3] Test the admin usage display in `tests/e2e/admin-usage.spec.ts`

### Implementation for User Story 3

- [ ] T018 [US3] Return `unlimited` from `get_usage` in `supabase/migrations/20261228010500_admin_usage_view.sql`
- [ ] T019 [US3] Add `unlimited` to `UsageView` in `src/lib/ai/quota.ts`
- [ ] T020 [US3] Render the unlimited format in `src/components/settings/usage-counter.tsx`

**Checkpoint**: All user stories are functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Documentation and final validation

- [ ] T021 [P] Document granting and revoking admin status in `README.md`
- [ ] T022 Run every check in `specs/002-admin-unlimited-ai/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Requires owner approval and the completed base feature.
- **Foundational (Phase 2)**: Depends on Setup and blocks all user stories.
- **User Stories (Phases 3 to 5)**: Depend on Foundational.
- **Polish (Phase 6)**: Depends on all user stories.

### User Story Dependencies

- **US1 (P1)**: After Foundational.
- **US2 (P1)**: After Foundational. Its integration test relies on US1's exemption.
- **US3 (P2)**: After Foundational.

### Within Each User Story

- Write tests first and confirm they fail.
- Migrations before library changes, library changes before UI.
- T009 and T019 both edit `src/lib/ai/quota.ts` and run in sequence.

---

## Parallel Examples

### User Story 1

```text
T005, T006  tests
```

### User Story 2

```text
T012, T013  tests
```

### User Story 3

```text
T016, T017  tests
```

---

## Implementation Strategy

### MVP First

1. Complete Setup and Foundational.
2. Complete User Story 1 and User Story 2 together, so unlimited access ships with secure role management.

### Incremental Delivery

1. US1 and US2: unlimited usage with owner-controlled roles
2. US3: admin usage display
3. Polish

---

## Notes

- Run Supabase commands with `npx supabase`.
- Never grant `service_role` write access to `private.admin_users`.
