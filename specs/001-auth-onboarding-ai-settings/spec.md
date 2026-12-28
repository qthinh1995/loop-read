# Feature Specification: Authentication, Onboarding, and AI Settings

**Feature Branch**: `001-auth-onboarding-ai-settings`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "Build user authentication, onboarding profile setup, and AI settings for LoopRead. Auth: Email/password signup and sign-in, plus optional Google OAuth. Onboarding: New users set their target English CEFR level (A1, A2, B1, B2, C1, or C2), native language (e.g., Vietnamese), and multi-select interesting topics (e.g., Technology, Travel, Cooking, Business, Gaming, Movies). Users can update these later in Settings. AI Settings (BYOK): Users can add, update, or remove their personal Google AI Studio (Gemini) API key. On save, validate the key via a lightweight test request and show a clear status badge (Active, Invalid Key, or Quota Exceeded). Keys must be encrypted server-side and never displayed in plaintext again. Free Quota Fallback: Users without a personal key—or whose key hits a rate limit—automatically fall back to a limited daily free quota powered by the platform's master key, with a clear usage counter in Settings (e.g., "3/5 free AI actions used today")."

## Clarifications

### Session 2026-12-28

- Q: What should count as one free AI action? → A: One action for each learner request that produces a new AI result, even if that request takes several internal steps or retries.
- Q: How should AI work that LoopRead runs automatically for a learner be paid for? → A: Use the same rules as learner requests: the personal key first, otherwise one free action.
- Q: How should the free AI allowance be tested before LoopRead's AI features are built? → A: Check the allowance and key rules behind the scenes with simulated AI actions, and add no learner-facing AI tool.
- Q: Which native languages should learners be able to choose? → A: A short list of widely spoken languages chosen by the product team, including Vietnamese.
- Q: Should LoopRead also limit the total number of free AI actions across all learners each day? → A: Yes, pause free AI actions for everyone once a daily platform-wide limit is reached, while personal keys keep working.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create an Account and Sign In (Priority: P1)

A learner creates a LoopRead account with an email address and password, signs in on later visits, and signs out when finished. The learner's profile and settings stay attached to that account across devices.

**Why this priority**: Every other part of this feature belongs to a specific learner, so a working account is the foundation.

**Independent Test**: Can be fully tested by signing up with a new email address, confirming it, signing out, and signing back in. This delivers a private, persistent learner account.

**Acceptance Scenarios**:

1. **Given** a visitor with an unused email address, **When** they sign up with a valid email and password, **Then** an account is created and they are asked to confirm their email address.
2. **Given** a learner who has confirmed their email address, **When** they sign in with the correct email and password, **Then** they enter LoopRead as that account.
3. **Given** a visitor on the sign-in screen, **When** they submit an incorrect email or password, **Then** access is denied and a generic message says the credentials are incorrect.
4. **Given** a visitor signing up, **When** the email is malformed or the password is too weak, **Then** no account is created and the specific field problem is explained.
5. **Given** a signed-in learner, **When** they sign out, **Then** their session ends and account pages are no longer accessible on that device.
6. **Given** a learner who forgot their password, **When** they request a password reset and follow the emailed instructions, **Then** they can set a new password and sign in with it.
7. **Given** a signed-out visitor, **When** they try to open an account page such as Settings, **Then** they are taken to sign in.
8. **Given** a signed-in learner, **When** they close and reopen LoopRead while their session is still valid, **Then** they remain signed in.
9. **Given** two learners with separate accounts, **When** one learner tries to view or change the other's profile, key settings, or usage, **Then** access is denied.

---

### User Story 2 - Set Up and Update a Learning Profile (Priority: P1)

After signing in for the first time, a learner chooses their target English level, their native language, and the topics they enjoy reading about. They can change any of these choices later in Settings.

**Why this priority**: LoopRead's reading experience depends on knowing the learner's level, language, and interests.

**Independent Test**: Can be fully tested by completing onboarding as a new learner, then changing a choice in Settings and confirming it is kept. This delivers a learning profile that other features can use.

**Acceptance Scenarios**:

1. **Given** a learner who has not completed onboarding, **When** they sign in, **Then** onboarding is shown before the rest of LoopRead.
2. **Given** a learner in onboarding, **When** they choose one target level from A1, A2, B1, B2, C1, or C2, choose a native language, select one or more topics, and submit, **Then** the profile is saved and they enter LoopRead.
3. **Given** a learner in onboarding, **When** any required choice is missing, **Then** they cannot finish and are told what is still needed.
4. **Given** a learner who has completed onboarding, **When** they sign in again, **Then** onboarding is skipped.
5. **Given** a learner in Settings, **When** they change their target level, native language, or topics and save, **Then** the new choices are stored and shown on their next visit from any device.

---

### User Story 3 - Use the Daily Free AI Quota (Priority: P2)

A learner without a personal AI key can still use LoopRead's AI features within a daily free allowance. Settings shows how much of that allowance has been used today.

**Why this priority**: Most new learners will not bring their own key, so the free allowance is how they first experience the product's AI features.

**Independent Test**: Can be fully tested by running simulated AI actions behind the scenes for a learner with no personal key until the daily limit is reached, and checking the counter in Settings. This delivers bounded, free access to AI features.

**Acceptance Scenarios**:

1. **Given** a learner with no personal key and free actions remaining, **When** they perform an AI action, **Then** the action is completed using the platform's free allowance and one free action is counted.
2. **Given** a learner who has used 3 of 5 free actions today, **When** they open Settings, **Then** they see "3/5 free AI actions used today".
3. **Given** a learner who has used all of today's free actions and has no usable personal key, **When** they try another AI action, **Then** the action is refused and they are told when the allowance resets and that they can add a personal key.
4. **Given** a learner who used free actions yesterday, **When** a new quota day begins, **Then** their counter returns to zero used.
5. **Given** a free AI action that fails because of a service problem, **When** the failure is reported, **Then** that action is not counted against the learner's allowance.
6. **Given** a learner with no personal key and free actions remaining, **When** LoopRead automatically produces a new AI result for that learner, **Then** one free action is counted.
7. **Given** the platform-wide daily limit has been reached, **When** a learner with free actions remaining and no usable personal key tries an AI action, **Then** the action is refused, no free action is counted for that learner, and they are told when free actions resume.

---

### User Story 4 - Manage a Personal AI Key (Priority: P2)

A learner adds their own Google AI Studio (Gemini) key in Settings so their AI actions run on their own account. LoopRead checks the key when it is saved and shows its status. The learner can replace or remove the key at any time, and the saved key is never shown again.

**Why this priority**: A personal key lets committed learners go beyond the free allowance while keeping platform costs low.

**Independent Test**: Can be fully tested by saving a valid key, confirming the Active badge, replacing it, and removing it. This delivers secure use of a learner-owned AI key.

**Acceptance Scenarios**:

1. **Given** a learner with no personal key, **When** they save a valid key, **Then** the key is checked, stored, and marked with an Active badge.
2. **Given** a learner saving a key, **When** the provider rejects the key, **Then** the key is stored and marked with an Invalid Key badge, with guidance to replace or remove it.
3. **Given** a learner saving a key, **When** the provider reports that the key's usage limit is reached, **Then** the key is stored and marked with a Quota Exceeded badge.
4. **Given** a saved key, **When** the learner returns to Settings, **Then** they see that a key is configured and its status, and no part of the key is displayed.
5. **Given** a saved key, **When** the learner saves a replacement key, **Then** the replacement is checked and becomes the only stored key.
6. **Given** a saved key, **When** the learner removes it and confirms, **Then** the key is permanently deleted and later AI actions use the free allowance.
7. **Given** an Active personal key, **When** the learner performs an AI action, **Then** the action uses the personal key and the free counter does not change.
8. **Given** a personal key that reaches its usage limit during an AI action and free actions remaining, **When** that limit is reached, **Then** the same action is completed automatically using the free allowance and the badge changes to Quota Exceeded.
9. **Given** a personal key marked Invalid Key, **When** the learner tries an AI action, **Then** the action is not performed and they are asked to replace or remove the key.
10. **Given** a personal key marked Quota Exceeded, **When** a later AI action succeeds with that key, **Then** the badge returns to Active.
11. **Given** a saved key, **When** stored data, logs, error reports, analytics, and device caches are inspected, **Then** the key is not present in readable form.

---

### User Story 5 - Sign In with Google (Priority: P3)

A learner chooses to continue with their Google account instead of creating a separate password.

**Why this priority**: Google sign-in reduces friction, but email and password already provide full access.

**Independent Test**: Can be fully tested by continuing with a Google account and reaching onboarding or the main experience. This delivers a faster way to enter LoopRead.

**Acceptance Scenarios**:

1. **Given** a visitor who has never used LoopRead, **When** they continue with Google and approve access, **Then** an account is created and onboarding is shown.
2. **Given** a returning learner who uses Google, **When** they continue with Google, **Then** they enter their existing account.
3. **Given** a visitor who starts Google sign-in, **When** they cancel, **Then** they return to the sign-in screen without being signed in.
4. **Given** an existing confirmed email account with the same address as the Google account, **When** the learner continues with Google, **Then** they enter that same account.

---

### Edge Cases

- If the learner is offline, sign-in, sign-up, saving onboarding, and saving Settings show a clear offline state and keep the learner's unsaved non-secret input.
- If a learner leaves onboarding partway through, onboarding is shown again on the next sign-in.
- If someone signs up with an email address that is already registered, no second account is created and the response does not reveal whether that address has an account.
- If a learner tries to sign in before confirming their email, they are told to confirm it and can request a new confirmation email.
- If a session expires, the learner is asked to sign in again.
- If repeated failed sign-in attempts occur, further attempts are temporarily slowed or blocked.
- If the key check cannot be completed because the provider is unavailable, the submitted key is not saved, any previously saved key is kept, and the learner is asked to try again.
- If a learner submits an empty key, nothing is saved and the field is flagged.
- If a personal key is found to be invalid during a later AI action, the badge changes to Invalid Key and the learner is asked to replace or remove it.
- If a personal key hits its limit and no free actions remain, the action is refused with an explanation of both limits.
- If a learner's request is answered with a previously saved AI result, no free action is counted, and the result is available even when the daily allowance is used up.
- If an AI action needs several internal steps or retries to produce one new AI result, only one free action is counted.
- If automatic AI work cannot run because the learner's personal key is invalid or no free actions remain, that work is skipped.
- If several AI actions are started at the same time, the learner still cannot exceed the daily free limit.
- If the platform-wide daily limit is reached, learners with a working personal key can still perform AI actions, and previously saved AI results remain available.
- If the platform's own AI access is temporarily unavailable or limited, the learner sees a message to try again later and no free action is counted.
- If a learner removes and re-adds a personal key, today's free usage stays the same.
- If a learner saves Settings from two devices, the most recent save is kept.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Visitors MUST be able to create an account with an email address and password.
- **FR-002**: System MUST require a valid email format and a password of at least 8 characters.
- **FR-003**: System MUST require confirmation of the email address before an email-and-password account can be used, and MUST let the learner request a new confirmation email.
- **FR-004**: Learners MUST be able to sign in with their email and password and to sign out.
- **FR-005**: System MUST show a generic error for incorrect sign-in credentials and MUST NOT reveal whether an email address is registered.
- **FR-006**: Learners MUST be able to reset a forgotten password through an emailed reset link.
- **FR-007**: System MUST limit repeated failed sign-in attempts.
- **FR-008**: Learners MUST be able to sign up and sign in with a Google account as an alternative to email and password.
- **FR-009**: System MUST treat a Google sign-in and a confirmed email account with the same email address as one account.
- **FR-010**: System MUST keep a learner signed in across visits until they sign out or their session expires, and MUST require sign-in for a learner to access onboarding, Settings, and AI actions.
- **FR-011**: System MUST allow each learner to view and change only their own profile, key settings, and usage.
- **FR-012**: System MUST present onboarding to any signed-in learner who has not completed it, before granting access to the rest of LoopRead.
- **FR-013**: Onboarding MUST collect one target English level chosen from A1, A2, B1, B2, C1, and C2.
- **FR-014**: Onboarding MUST collect one native language chosen from a short, predefined list of widely spoken languages that includes Vietnamese and excludes English. Learners MUST NOT be able to enter a language outside this list.
- **FR-015**: Onboarding MUST collect at least one topic from a predefined multi-select list that includes Technology, Travel, Cooking, Business, Gaming, and Movies.
- **FR-016**: Learners MUST be able to view and update their target level, native language, and topics in Settings under the same rules as onboarding.
- **FR-017**: Learners MUST be able to add, replace, and remove one personal Google AI Studio (Gemini) key in Settings, with confirmation required before removal.
- **FR-018**: System MUST check a submitted key with a minimal provider request each time it is saved and MUST record the result as Active, Invalid Key, or Quota Exceeded.
- **FR-019**: System MUST display the recorded key status as a badge in Settings.
- **FR-020**: System MUST NOT save a submitted key when the check cannot be completed, and MUST keep any previously saved key unchanged in that case.
- **FR-021**: System MUST encrypt a personal key on the server before storing it and MUST NOT store the key in readable form.
- **FR-022**: System MUST NOT display or send back any part of a saved key to the learner's device; the device may only learn whether a key is configured and its status.
- **FR-023**: System MUST keep personal keys and the platform's own AI credentials out of logs, error reports, analytics, and device caches.
- **FR-024**: System MUST permanently delete a personal key when the learner removes it or replaces it.
- **FR-025**: System MUST use the learner's personal key first for AI actions when a key is configured and is not marked Invalid Key.
- **FR-026**: System MUST automatically use the free allowance for an AI action when the learner has no personal key or when the personal key reaches its usage limit.
- **FR-027**: System MUST refuse AI actions while a personal key is marked Invalid Key and MUST prompt the learner to replace or remove it.
- **FR-028**: System MUST update the key status badge when a later AI action shows that the key is working, limited, or invalid.
- **FR-029**: System MUST give each learner a daily allowance of 5 free AI actions and MUST enforce that limit before starting each free action, including when actions happen at the same time.
- **FR-030**: System MUST count exactly one free action for each AI action that produces a new AI result using the free allowance, regardless of the number of internal steps or retries needed. System MUST NOT count actions completed with a personal key, results reused from earlier, key checks, or actions that fail because of a service problem.
- **FR-031**: System MUST reset each learner's free usage and the platform-wide free usage once per day at the same fixed time.
- **FR-032**: System MUST show the learner's free usage in Settings in the form "X/Y free AI actions used today".
- **FR-033**: System MUST refuse a free AI action when the allowance is used up and MUST tell the learner when it resets and that a personal key can be added.
- **FR-034**: System MUST show a clear offline state when an action in this feature needs a connection that is unavailable.
- **FR-035**: System MUST treat AI work that LoopRead runs automatically on a learner's behalf as an AI action for that learner, applying the same personal key, fallback, and free allowance rules as a learner request.
- **FR-036**: System MUST provide one shared way for LoopRead's AI features to run an AI action under the personal key and free allowance rules, and MUST report refusals to those features with the reason and, when the allowance or the platform-wide limit is reached, the reset time.
- **FR-037**: System MUST enforce a platform-wide daily limit on the total number of free AI actions across all learners before starting each free action, including when actions happen at the same time.
- **FR-038**: When the platform-wide daily limit is reached, System MUST refuse free AI actions for all learners until the next quota day, MUST NOT count those refusals against any learner, MUST tell the learner when free actions resume, and MUST continue to serve AI actions that use a personal key.

### Key Entities *(include if feature involves data)*

- **Account**: A learner's identity in LoopRead, including their email address, whether it is confirmed, and the sign-in methods they use.
- **Learning Profile**: The learner's target English level, native language, selected topics, and whether onboarding is complete. Each account has one profile.
- **Topic**: A predefined area of interest that learners can select.
- **Native Language**: A predefined language that learners can select as their own.
- **Personal AI Key**: The learner's protected Google AI Studio (Gemini) key, together with its status and when that status was last checked. Each account has at most one.
- **Daily AI Usage**: The number of free AI actions an account has used on a given quota day, compared with the daily limit.
- **Platform Daily AI Usage**: The total number of free AI actions used by all learners on a given quota day, compared with the platform-wide daily limit.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 90% of new learners can create an account and complete onboarding in under 3 minutes, excluding time spent waiting for the confirmation email.
- **SC-002**: Returning learners can sign in and reach their learning content in under 30 seconds.
- **SC-003**: 95% of saved AI keys receive a status within 5 seconds of being submitted.
- **SC-004**: No saved AI key is ever visible to a learner, exposed on their device, or found in readable form in stored data or records.
- **SC-005**: 100% of AI actions by learners without a personal key are served from the free allowance while both the learner's actions and the platform-wide allowance remain.
- **SC-006**: No learner is able to use more than their daily free allowance in a single quota day, and total free usage never exceeds the platform-wide daily limit.
- **SC-007**: The usage counter in Settings matches the number of free actions the learner has completed that day in 100% of checks.
- **SC-008**: 90% of learners who reach the free limit understand why their action was refused and what they can do next, measured once a learner-facing AI feature is available.

## Assumptions

- The daily free allowance is 5 AI actions per learner, following the example given. The product owner may change this number for all learners.
- The platform-wide daily limit starts at 500 free AI actions across all learners, and the product owner may change this number.
- An AI action is one learner request, or one automatic task run on a learner's behalf, that produces a new AI result. The AI features themselves are defined elsewhere and rely on this feature to choose which access to use.
- This feature provides no learner-facing AI tool. Until an AI feature is built, the key selection and free allowance rules are verified behind the scenes with simulated AI actions.
- The quota day resets at midnight UTC for all learners, and the reset time is shown to learners in their local time.
- Invalid keys do not fall back to the free allowance, because fallback was specified only for learners without a key and for keys that hit a usage limit.
- A key that is checked and found invalid or limited is still stored so that its status can be shown.
- Google sign-in is an additional option offered to learners alongside email and password.
- Onboarding is required and cannot be skipped.
- Topics come from a fixed list managed by the product team; learners cannot create custom topics.
- Native languages come from a short, fixed list managed by the product team. The initial list is Vietnamese, Chinese, Japanese, Korean, Spanish, French, Portuguese, Indonesian, Thai, Hindi, and Arabic, and the product team may change it.
- Account deletion, changing the account email address, paid plans, and administrator tools are out of scope for this feature.
- This feature depends on Google for sign-in and AI access, on an email delivery service for confirmation and reset messages, and on a platform-owned AI credential for the free allowance.
