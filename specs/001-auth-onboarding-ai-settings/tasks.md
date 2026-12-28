# Tasks: Authentication, Onboarding, and AI Settings

**Input**: Design documents from `/specs/001-auth-onboarding-ai-settings/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Included because the constitution's quality gates require automated tests and plan.md defines the test suites.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1 to US5)
- Paths are relative to the repository root

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create `package.json` with Next.js 16, React 19, TypeScript 6.0, Tailwind CSS 4, Zod 4, `@supabase/supabase-js`, `@supabase/ssr`, `@google/genai`, `@serwist/turbopack`, and `server-only`, pinned to Node.js 24
- [X] T002 [P] Configure strict TypeScript and the `@/` alias in `tsconfig.json`
- [X] T003 [P] Configure the app and Serwist integration in `next.config.ts`
- [X] T004 [P] Configure Tailwind CSS in `postcss.config.mjs`
- [X] T005 [P] Configure ESLint with `eslint-config-next` in `eslint.config.mjs`
- [X] T006 [P] Ignore build output, `.env.local`, and Supabase temp files in `.gitignore`
- [X] T007 [P] List every variable from quickstart.md in `.env.example`
- [X] T008 [P] Configure separate unit and integration projects in `vitest.config.ts`
- [X] T009 [P] Configure Playwright for `tests/e2e/` in `playwright.config.ts`
- [X] T010 Add `dev`, `build`, `start`, `typecheck`, `lint`, `test`, `test:integration`, and `test:e2e` scripts to `package.json`
- [X] T011 Initialize local Supabase with `npx supabase init` to create `supabase/config.toml`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that every user story needs

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T012 [P] Validate server environment variables with Zod in `src/lib/env.ts`
- [X] T013 [P] Implement the allowlisted structured logger in `src/lib/logger.ts`
- [X] T014 [P] Test that unlisted log fields are dropped in `tests/unit/logger.test.ts`
- [X] T015 [P] Define warm paper design tokens and reduced-motion rules in `src/app/globals.css`
- [X] T016 [P] Define the shared `ActionResult` and `ActionError` types in `src/actions/result.ts`
- [X] T017 [P] Create the cookie-based server Supabase client with `HttpOnly` cookies in `src/lib/supabase/server.ts`
- [X] T018 [P] Create the server-only privileged Supabase client in `src/lib/supabase/admin.ts`
- [X] T019 [P] Create the IP-forwarding auth client in `src/lib/supabase/auth-client.ts`
- [X] T020 Create the `private` schema and revoke default access in `supabase/migrations/20261228000100_private_schema.sql`
- [X] T021 Add `private.throttle_events` and the throttle functions in `supabase/migrations/20261228000200_throttle.sql`, following data-model.md `ThrottleCounters.bucket`, `ThrottleCounters.subject_hash`, and `ThrottleCounters.created_at`
- [X] T022 Implement HMAC-hashed throttle checks in `src/lib/auth/throttle.ts`
- [X] T023 Implement `getCurrentUser` and `requireUser` in `src/lib/auth/session.ts`
- [X] T024 Implement session refresh and the signed-in route guard in `src/proxy.ts`
- [X] T025 Create the root layout in `src/app/layout.tsx`
- [X] T026 [P] Create shared button, input, and field components in `src/components/ui/`
- [X] T027 [P] Create an offline-aware form helper that keeps non-secret input in `src/components/ui/online-form.tsx`
- [X] T028 Create the signed-in shell and home placeholder in `src/app/(app)/layout.tsx` and `src/app/(app)/page.tsx`
- [X] T029 Create the empty Settings page in `src/app/(app)/settings/page.tsx`
- [X] T030 [P] Add test helpers that create confirmed users in `tests/integration/helpers.ts`

**Checkpoint**: Foundation ready. User story implementation can begin.

---

## Phase 3: User Story 1 - Create an Account and Sign In (Priority: P1) 🎯 MVP

**Goal**: Learners can sign up, confirm their email, sign in, sign out, and reset their password.

**Independent Test**: Sign up with a new email, confirm it, sign out, and sign back in.

### Tests for User Story 1

- [X] T031 [P] [US1] Test auth input validation and safe redirects in `tests/unit/auth-validation.test.ts`
- [X] T032 [P] [US1] Test neutral sign-up responses, generic sign-in errors, and throttling in `tests/integration/auth.test.ts`
- [X] T033 [P] [US1] Test sign-up, confirmation, sign-out, sign-in, and password reset in `tests/e2e/auth.spec.ts`

### Implementation for User Story 1

- [X] T034 [US1] Enable email confirmation, the password minimum, and session settings in `supabase/config.toml`, following data-model.md `Account.email`, and `Account.email_confirmed_at`, plus the password rule under data-model.md Account
- [X] T035 [P] [US1] Add `token_hash` email templates in `supabase/templates/confirmation.html` and `supabase/templates/recovery.html`
- [X] T036 [P] [US1] Define auth input schemas in `src/lib/auth/schemas.ts`, following data-model.md `Account.email` and the password rule under data-model.md Account
- [X] T037 [P] [US1] Implement the relative-path redirect sanitizer in `src/lib/auth/redirect.ts`
- [X] T038 [US1] Implement `signUp`, `signIn`, `resendConfirmation`, `requestPasswordReset`, `updatePassword`, and `signOut` per contracts/server-actions.md in `src/actions/auth.ts`
- [X] T039 [P] [US1] Implement email link verification in `src/app/auth/confirm/route.ts`
- [X] T040 [P] [US1] Create the auth page layout in `src/app/(auth)/layout.tsx`
- [X] T041 [US1] Build the sign-up form and page in `src/components/auth/sign-up-form.tsx` and `src/app/(auth)/sign-up/page.tsx`
- [X] T042 [P] [US1] Build the sign-in form and page, including the unconfirmed-email resend option, in `src/components/auth/sign-in-form.tsx` and `src/app/(auth)/sign-in/page.tsx`
- [X] T043 [P] [US1] Build the check-email page with resend in `src/app/(auth)/check-email/page.tsx`
- [X] T044 [P] [US1] Build the forgot-password page in `src/app/(auth)/forgot-password/page.tsx`
- [X] T045 [P] [US1] Build the reset-password page in `src/app/(auth)/reset-password/page.tsx`
- [X] T046 [US1] Add a sign-out button in `src/components/auth/sign-out-button.tsx` and render it in `src/app/(app)/settings/page.tsx`
- [X] T047 [US1] Redirect signed-in learners away from `/sign-in` and `/sign-up` in `src/proxy.ts`

**Checkpoint**: User Story 1 is fully functional and independently testable.

---

## Phase 4: User Story 2 - Set Up and Update a Learning Profile (Priority: P1)

**Goal**: New learners complete onboarding and can later edit their profile in Settings.

**Independent Test**: Complete onboarding as a new learner, change a choice in Settings, and confirm it persists.

### Tests for User Story 2

- [X] T048 [P] [US2] Test profile input validation in `tests/unit/profile-validation.test.ts`
- [X] T049 [P] [US2] Test profile row-level security and `save_profile` rules in `supabase/tests/profiles.test.sql`
- [X] T050 [P] [US2] Test onboarding and Settings profile updates in `tests/e2e/onboarding.spec.ts`

### Implementation for User Story 2

- [X] T051 [US2] Create the lookup tables in `supabase/migrations/20261228000300_lookups.sql`, following data-model.md `Topic.code`, `Topic.label`, `Topic.sort_order`, `Topic.is_active`, `NativeLanguage.code`, `NativeLanguage.label`, `NativeLanguage.sort_order`, and `NativeLanguage.is_active`
- [X] T052 [US2] Seed the topics from research.md R6 and the native languages from data-model.md in `supabase/migrations/20261228000400_seed_lookups.sql`
- [X] T053 [US2] Create the profile tables and read policies in `supabase/migrations/20261228000500_profiles.sql`, following data-model.md `LearningProfile.user_id`, `LearningProfile.target_level`, `LearningProfile.native_language`, `LearningProfile.onboarded_at`, `LearningProfile.updated_at`, `ProfileTopics.user_id`, and `ProfileTopics.topic_code`
- [X] T054 [US2] Add the atomic `save_profile` function in `supabase/migrations/20261228000600_save_profile.sql`
- [X] T055 [P] [US2] Define the profile input schema in `src/lib/profile/schemas.ts`, following data-model.md `LearningProfile.target_level`, `LearningProfile.native_language`, and `ProfileTopics.topic_code`
- [X] T056 [US2] Implement profile and lookup reads and the `save_profile` call in `src/lib/profile/repository.ts`
- [X] T057 [US2] Implement the `saveProfile` action in `src/actions/profile.ts`
- [X] T058 [US2] Build the shared profile form in `src/components/profile/profile-form.tsx`
- [X] T059 [US2] Build the onboarding page in `src/app/onboarding/page.tsx`
- [X] T060 [US2] Enforce the onboarding guards from contracts/routes.md in `src/app/(app)/layout.tsx` and `src/app/onboarding/page.tsx`
- [X] T061 [US2] Add the profile section to `src/app/(app)/settings/page.tsx`

**Checkpoint**: User Stories 1 and 2 work.

---

## Phase 5: User Story 3 - Use the Daily Free AI Quota (Priority: P2)

**Goal**: AI actions run on the platform's free allowance within per-learner and platform-wide daily limits.

**Independent Test**: Run simulated AI actions for a learner with no key until the limit is reached and check the Settings counter.

### Tests for User Story 3

- [X] T062 [US3] Create a fake Gemini server with scripted responses in `tests/fakes/gemini.ts`
- [X] T063 [P] [US3] Test structured output validation and the single retry in `tests/unit/ai-client.test.ts`
- [X] T064 [P] [US3] Test quota limits, concurrency, release on failure, saved results, automatic origin, and UTC reset in `tests/integration/quota.test.ts`
- [X] T065 [P] [US3] Test usage row-level security and quota function grants in `supabase/tests/quota.test.sql`
- [X] T066 [P] [US3] Test the Settings usage counter in `tests/e2e/usage.spec.ts`

### Implementation for User Story 3

- [X] T067 [US3] Create the quota tables in `supabase/migrations/20261228000700_ai_quota.sql`, following data-model.md `AIQuotaSettings.id`, `AIQuotaSettings.user_daily_limit`, `AIQuotaSettings.platform_daily_limit`, `DailyAIUsage.user_id`, `DailyAIUsage.quota_day`, `DailyAIUsage.used`, `PlatformDailyAIUsage.quota_day`, `PlatformDailyAIUsage.used`, `FreeActionReservation.id`, `FreeActionReservation.user_id`, `FreeActionReservation.quota_day`, `FreeActionReservation.action`, `FreeActionReservation.origin`, and `FreeActionReservation.expires_at`
- [X] T068 [US3] Add `reserve_free_action`, `commit_free_action`, `release_free_action`, and `get_usage` with fixed lock ordering in `supabase/migrations/20261228000800_ai_quota_functions.sql`
- [X] T069 [P] [US3] Wrap the quota functions in `src/lib/ai/quota.ts`
- [X] T070 [P] [US3] Classify Gemini errors into invalid key, quota, and unavailable in `src/lib/ai/errors.ts`
- [X] T071 [US3] Implement `AiClient` with Zod-validated `generateStructured` and `generateRaw` in `src/lib/ai/client.ts`
- [X] T072 [US3] Implement `runAiAction` for saved results and master-key runs per contracts/ai-action.md in `src/lib/ai/run-ai-action.ts`
- [X] T073 [P] [US3] Build the usage counter with a local-time reset in `src/components/settings/usage-counter.tsx`
- [X] T074 [US3] Render the usage counter in `src/app/(app)/settings/page.tsx`

**Checkpoint**: User Story 3 works with simulated AI actions.

---

## Phase 6: User Story 4 - Manage a Personal AI Key (Priority: P2)

**Goal**: Learners can add, replace, and remove an encrypted personal key that AI actions use first.

**Independent Test**: Save a valid key, confirm the Active badge, replace it, and remove it.

### Tests for User Story 4

- [X] T075 [P] [US4] Test encryption, unique nonces, and account binding in `tests/unit/crypto.test.ts`
- [X] T076 [P] [US4] Test key validation outcomes in `tests/unit/key-validation.test.ts`
- [X] T077 [P] [US4] Test that stored keys are encrypted and absent from responses and logs in `tests/integration/api-key.test.ts`
- [X] T078 [P] [US4] Test personal-key selection, fallback, and status transitions in `tests/integration/ai-fallback.test.ts`
- [X] T079 [P] [US4] Test that key functions are denied to learners in `supabase/tests/api_keys.test.sql`
- [X] T080 [P] [US4] Test adding, replacing, and removing a key in `tests/e2e/api-key.spec.ts`

### Implementation for User Story 4

- [X] T081 [US4] Create `private.user_api_keys` and its functions in `supabase/migrations/20261228000900_api_keys.sql`, following data-model.md `PersonalAIKey.user_id`, `PersonalAIKey.key_id`, `PersonalAIKey.ciphertext`, `PersonalAIKey.nonce`, `PersonalAIKey.auth_tag`, `PersonalAIKey.key_version`, `PersonalAIKey.status`, `PersonalAIKey.checked_at`, and `PersonalAIKey.created_at`
- [X] T082 [P] [US4] Implement AES-256-GCM encryption and decryption in `src/lib/crypto/api-key.ts`, following data-model.md `PersonalAIKey.nonce` and `PersonalAIKey.auth_tag`
- [X] T083 [US4] Implement the key store and the status-only `ApiKeyView` in `src/lib/ai/key-store.ts`
- [X] T084 [US4] Implement the timed key validation request in `src/lib/ai/validate-key.ts`
- [X] T085 [US4] Implement throttled `saveApiKey` and `removeApiKey` in `src/actions/api-key.ts`, following the plaintext input rule under data-model.md Personal AI Key
- [X] T086 [US4] Add personal-key selection, fallback, and status updates to `src/lib/ai/run-ai-action.ts`
- [X] T087 [P] [US4] Build the key status badge in `src/components/settings/key-status-badge.tsx`
- [X] T088 [US4] Build the key form with removal confirmation in `src/components/settings/api-key-form.tsx`
- [X] T089 [US4] Render the key form in `src/app/(app)/settings/page.tsx`

**Checkpoint**: User Story 4 works.

---

## Phase 7: User Story 5 - Sign In with Google (Priority: P3)

**Goal**: Learners can continue with a Google account.

**Independent Test**: Continue with Google and reach onboarding or the home page.

### Tests for User Story 5

- [X] T090 [P] [US5] Test OAuth callback success, cancellation, and errors in `tests/unit/oauth-callback.test.ts`

### Implementation for User Story 5

- [X] T091 [P] [US5] Configure the Google provider from environment variables in `supabase/config.toml`, following data-model.md `Account.auth.identities`
- [X] T092 [P] [US5] Add the Google OAuth variables to `.env.example`
- [X] T093 [US5] Implement `signInWithGoogle` in `src/actions/oauth.ts`
- [X] T094 [P] [US5] Implement the PKCE callback in `src/app/auth/callback/route.ts`
- [X] T095 [US5] Build the Continue with Google button in `src/components/auth/google-button.tsx` and add it to `src/app/(auth)/sign-in/page.tsx` and `src/app/(auth)/sign-up/page.tsx`

**Checkpoint**: All user stories are functional.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: PWA support, hardening, and final validation

- [X] T096 [P] Add the web app manifest in `src/app/manifest.ts` and icons in `public/icons/`
- [X] T097 [P] Build the offline page in `src/app/offline/page.tsx`
- [X] T098 Implement the static-only service worker in `src/app/sw.ts` and serve it from `src/app/serwist/[path]/route.ts`
- [X] T099 Register the service worker in `src/app/layout.tsx`
- [X] T100 Test offline form behavior and that Cache Storage holds no account data in `tests/e2e/offline.spec.ts`
- [X] T101 [P] Add security headers in `next.config.ts`
- [X] T102 [P] Check contrast and keyboard access across forms in `tests/e2e/accessibility.spec.ts`
- [X] T103 [P] Add local development seed data in `supabase/seed.sql`
- [X] T104 [P] Document setup and commands in `README.md`
- [X] T105 Run every check in `specs/001-auth-onboarding-ai-settings/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Starts immediately.
- **Foundational (Phase 2)**: Depends on Setup and blocks all user stories.
- **User Stories (Phases 3 to 7)**: Depend on Foundational.
- **Polish (Phase 8)**: Depends on the user stories being delivered.

### User Story Dependencies

- **US1 (P1)**: After Foundational.
- **US2 (P1)**: After Foundational. Uses the session from US1 for end-to-end testing.
- **US3 (P2)**: After Foundational.
- **US4 (P2)**: After US3, because it extends `runAiAction`.
- **US5 (P3)**: After US1, because it adds to the sign-in and sign-up pages.

### Within Each User Story

- Write tests first and confirm they fail.
- Migrations before repositories, repositories before actions, actions before UI.
- Tasks touching `src/app/(app)/settings/page.tsx` or `src/proxy.ts` run in sequence.

### Parallel Opportunities

- Setup configuration tasks T002 to T009.
- Foundational library tasks T012 to T019.
- Test tasks at the start of each story.
- US2 and US3 can proceed alongside US1 once Foundational is done.

---

## Parallel Examples

### User Story 1

```text
T031, T032, T033  tests
T035, T036, T037  templates, schemas, redirects
T042, T043, T044, T045  auth pages
```

### User Story 2

```text
T048, T049, T050  tests
```

### User Story 3

```text
T063, T064, T065, T066  tests
T069, T070  quota wrapper and error classification
```

### User Story 4

```text
T075 to T080  tests
T082, T087  crypto and badge
```

### User Story 5

```text
T091, T092, T094  provider config, env, callback
```

---

## Implementation Strategy

### MVP First

1. Complete Setup and Foundational.
2. Complete User Story 1 and validate it independently.

### Incremental Delivery

1. US1: accounts
2. US2: learning profile
3. US3: free AI quota
4. US4: personal AI key
5. US5: Google sign-in
6. Polish: PWA and final validation

### Parallel Team Strategy

After Foundational, one developer takes US1 then US5, another takes US2, and a third takes US3 then US4.

---

## Notes

- Run Supabase commands with `npx supabase`.
- Keep all key handling in server-only modules.
- Stop at each checkpoint to validate the story.
