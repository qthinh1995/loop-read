# Feature Specification: Admin Accounts with Unlimited AI Usage

**Feature Branch**: `002-admin-unlimited-ai`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "add admin user which mean no AI useage limit"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Use AI Features Without a Daily Limit (Priority: P1)

An admin uses LoopRead's AI features as often as needed without being stopped by the daily free allowance or the platform-wide daily limit.

**Why this priority**: Unlimited AI usage is the purpose of the admin account and lets the team test and demonstrate LoopRead freely.

**Independent Test**: Can be fully tested by running more AI actions for an admin account than the daily allowance permits and confirming that each one completes. This delivers unrestricted AI access for admins.

**Acceptance Scenarios**:

1. **Given** an admin with no personal key who has already used more AI actions today than a learner's daily allowance, **When** the admin performs another AI action, **Then** the action is completed using the platform's AI access.
2. **Given** the platform-wide daily limit has been reached, **When** an admin with no usable personal key performs an AI action, **Then** the action is completed using the platform's AI access.
3. **Given** an admin whose personal key reaches its usage limit during an AI action, **When** that limit is reached, **Then** the same action is completed automatically using the platform's AI access.
4. **Given** an admin with an Active personal key, **When** the admin performs an AI action, **Then** the action uses the personal key.
5. **Given** an admin, **When** LoopRead runs automatic AI work on the admin's behalf, **Then** that work is also exempt from both daily limits.
6. **Given** an admin who starts several AI actions at the same time, **When** those actions run, **Then** none of them is refused because of a daily limit.
7. **Given** a known platform-wide daily usage count, **When** an admin completes a platform-funded AI action, **Then** the platform-wide count stays the same.
8. **Given** an admin with a personal key marked Invalid Key, **When** the admin tries an AI action, **Then** the action is refused and the admin is asked to replace or remove the key.

---

### User Story 2 - Grant and Revoke Admin Status Securely (Priority: P1)

The product owner decides which accounts are admins and can remove that status at any time. Learners cannot make themselves admins.

**Why this priority**: Unlimited AI usage costs the platform money, so only the product owner may grant it.

**Independent Test**: Can be fully tested by granting admin status to an existing account, confirming unlimited usage, revoking it, and confirming that normal limits apply again. This delivers controlled access to unlimited usage.

**Acceptance Scenarios**:

1. **Given** a visitor signing up, **When** the account is created, **Then** it is a regular learner account.
2. **Given** a confirmed learner account, **When** the product owner grants it admin status, **Then** its next AI action is exempt from both daily limits.
3. **Given** an admin account, **When** the product owner revokes its admin status, **Then** its next AI action follows the normal daily limits, with that day's platform-funded actions counted toward its allowance.
4. **Given** a learner, **When** they try to grant admin status to themselves or anyone else, **Then** the attempt is refused and the account's status is unchanged.
5. **Given** an admin, **When** they try to grant or revoke admin status for any account from within LoopRead, **Then** the attempt is refused.
6. **Given** an admin, **When** they try to view or change another learner's profile, key settings, or usage, **Then** access is denied.

---

### User Story 3 - See Admin Usage in Settings (Priority: P2)

An admin opens Settings and sees that their AI usage is unlimited, along with how many platform-funded AI actions they have used today.

**Why this priority**: Showing usage keeps admins aware of what they are consuming and makes their status clear.

**Independent Test**: Can be fully tested by performing AI actions as an admin and checking the usage shown in Settings. This delivers visibility into admin usage.

**Acceptance Scenarios**:

1. **Given** an admin who has used 12 platform-funded AI actions today, **When** they open Settings, **Then** they see "12 AI actions used today (unlimited)".
2. **Given** an admin who used AI actions yesterday, **When** a new quota day begins, **Then** their usage count returns to zero.
3. **Given** a regular learner, **When** they open Settings, **Then** they see the standard "X/Y free AI actions used today" counter.

## Edge Cases

- If admin status is revoked during a quota day, the platform-funded actions the account used that day count toward its daily allowance, so an account already over the allowance is refused further free actions that day.
- If admin status is granted to a learner who has used up today's allowance, the account can perform AI actions immediately.
- If admin status is revoked while an AI action is in progress, that action is allowed to finish.
- If an admin has a personal key marked Invalid Key, AI actions are refused and the admin is asked to replace or remove the key, as for any learner.
- If the platform's own AI access is unavailable or limited by the provider, the admin sees a message to try again later and the action is not counted.
- If an admin's request is answered with a previously saved AI result, no action is counted.
- If the product owner tries to grant admin status to an account whose email address is not confirmed, the status is not granted.
- If an account's admin status cannot be determined, the account is treated as a regular learner.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST assign every account exactly one role, either Learner or Admin, and MUST assign Learner to every new account.
- **FR-002**: Only the product owner MUST be able to grant or revoke the Admin role, and only for accounts with a confirmed email address.
- **FR-003**: System MUST prevent learners and admins from changing the role of any account, including their own.
- **FR-004**: System MUST check the account's current role before each AI action and MUST treat an account whose role cannot be determined as a Learner.
- **FR-005**: System MUST exempt Admin accounts from the per-learner daily free allowance and from the platform-wide daily limit.
- **FR-006**: System MUST apply the admin exemption to both learner-requested and automatic AI actions, including actions that run at the same time.
- **FR-007**: System MUST use an admin's personal key first when one is configured and is not marked Invalid Key, and MUST use the platform's AI access when the admin has no personal key or the personal key reaches its usage limit.
- **FR-008**: System MUST keep the existing Invalid Key behavior for admins, refusing AI actions and prompting the admin to replace or remove the key.
- **FR-009**: System MUST record the number of platform-funded AI actions each admin completes per quota day, using the same counting rules as free actions.
- **FR-010**: System MUST NOT count an admin's AI actions toward the platform-wide daily usage.
- **FR-011**: System MUST show admins their usage in Settings in the form "X AI actions used today (unlimited)" in place of the standard free usage counter.
- **FR-012**: System MUST apply the normal daily limits from the next AI action after the Admin role is revoked, counting that day's platform-funded actions toward the account's daily allowance.
- **FR-013**: System MUST give admins the same access to accounts, profiles, and keys as learners, limited to their own data.
- **FR-014**: System MUST keep the existing daily limits and usage counter unchanged for Learner accounts.

### Key Entities *(include if feature involves data)*

- **Account**: An existing LoopRead account, extended with a role of Learner or Admin.
- **Daily AI Usage**: The existing record of an account's platform-funded AI actions on a given quota day. For admins it is recorded for visibility and is not capped.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An admin can complete at least 50 platform-funded AI actions in one quota day without any refusal caused by a daily limit.
- **SC-002**: 100% of admin AI actions are served while the platform-wide daily limit is reached and the platform's AI access is available.
- **SC-003**: No learner or admin can change any account's role.
- **SC-004**: Granting or revoking admin status takes effect on the account's next AI action in 100% of checks.
- **SC-005**: Admin usage changes the platform-wide daily usage count by zero in 100% of checks.
- **SC-006**: The admin usage count in Settings matches the number of platform-funded AI actions completed that day in 100% of checks.
- **SC-007**: The product owner can grant or revoke admin status for an account in under 2 minutes.

## Assumptions

- The Admin role only removes the daily AI usage limits. It grants no administrator tools, user management, or access to other learners' data.
- The product owner grants and revokes admin status outside the learner-facing app. An in-app screen for managing admins is out of scope.
- Any number of accounts may be admins, and the product owner is expected to keep that number small.
- Admins complete onboarding and use the rest of LoopRead in the same way as learners.
- Admin usage is kept out of the platform-wide daily usage so that it does not use up the allowance shared by learners.
- Limits imposed by the AI provider itself still apply to admins.
- This feature builds on the accounts, personal key handling, and free allowance defined in the Authentication, Onboarding, and AI Settings feature. Until a learner-facing AI feature exists, the exemption is verified behind the scenes with simulated AI actions.
- The exemption is an intentional exception to the project's rule that all use of the platform's AI access has a daily limit, and that exception needs the project owner's approval before implementation.
