# Research: Authentication, Onboarding, and AI Settings

## R1. Application framework and toolchain

- **Decision**: One Next.js 16 App Router application in TypeScript 6.0 on Node.js 24 LTS, styled with Tailwind CSS 4 and validated with Zod 4. Linting uses ESLint with `eslint-config-next`.
- **Rationale**: Matches the constitution's required stack. TypeScript is held at 6.0 because `eslint-config-next` supports versions below 6.1. Node.js 24 satisfies both Next.js and the Gemini SDK.
- **Alternatives considered**: TypeScript 7 (not supported by the lint toolchain); a separate backend service (unneeded complexity).

## R2. Authentication and sessions

- **Decision**: Supabase Auth through `@supabase/ssr`, with sessions in cookies refreshed by `src/proxy.ts`. All auth operations run in Server Actions and Route Handlers, so no browser Supabase client is shipped. Session cookies are `HttpOnly`, `Secure` in production, and `SameSite=Lax`.
- **Rationale**: Keeps authentication secrets out of client-side JavaScript and caches, as principle I requires.
- **Alternatives considered**: Browser Supabase client (exposes tokens to page scripts).

Settings in `supabase/config.toml` and the hosted project:

| Setting | Value |
|---------|-------|
| Email confirmation | Enabled |
| Minimum password length | 8 |
| Access token lifetime | 1 hour, with refresh token rotation |
| Session lifetime | Persistent until sign-out; 30-day inactivity timeout where the Supabase plan supports it |
| Sign-out scope | Current device (`local`) |
| Google provider | Enabled, with automatic identity linking |

Email links use the `token_hash` flow through `/auth/confirm`, so a confirmation or reset link also works when opened on another device. Google sign-in returns through `/auth/callback` using PKCE. Redirect targets are restricted to relative paths inside the app.

## R3. Preventing account enumeration

- **Decision**: Sign-up, resend-confirmation, and password-reset requests always return the same neutral success message. Sign-in failures return one generic message. The unconfirmed-email state is shown only when Supabase reports `email_not_confirmed`, which requires the correct password.
- **Rationale**: Satisfies FR-005 while still supporting the unconfirmed-email edge case.
- **Alternatives considered**: Reporting "email already registered" (violates FR-005).

Supabase automatically links a Google identity to a confirmed account with the same email and removes unconfirmed identities, which covers FR-009.

## R4. Sign-in throttling

- **Decision**: Combine Supabase's built-in auth rate limits with an application throttle stored in Postgres. After 5 failed sign-ins for the same email within 15 minutes, or 20 from the same IP address, further attempts are blocked for 15 minutes. Email and IP are stored only as HMAC-SHA256 hashes. Sign-in, sign-up, and email-sending calls use a dedicated server client that forwards the learner's IP with `Sb-Forwarded-For` (IP address forwarding enabled in the Supabase project), so learners do not share one rate-limit bucket.
- **Rationale**: Gives a testable, per-account limit for FR-007 without another service.
- **Alternatives considered**: Redis-based limiter (extra infrastructure); Supabase limits alone (no per-account lockout).

## R5. Data access and isolation

- **Decision**: Enable row-level security on every table. Learners can read their own profile, topics, and usage. Writes to profiles go through a database function that replaces the profile and its topics in one transaction. Key material, quota mutations, and throttle data live in a `private` schema that is not exposed through the Data API and is reachable only with the server-side secret key.
- **Rationale**: Enforces FR-011 in the database and keeps secrets away from any client path.
- **Alternatives considered**: Storing encrypted keys in a public table (unnecessary exposure); an ORM (the Supabase client and SQL migrations are sufficient).

## R6. Profile options

- **Decision**: Store topics and native languages as seeded lookup tables with stable codes. Seed topics: Technology, Travel, Cooking, Business, Gaming, Movies, Sports, Music, Science, and Health. Seed languages: the 11 languages listed in the spec, using ISO 639-1 codes. Learners may select any number of topics from the list.
- **Rationale**: The product team can extend either list with a migration, and foreign keys reject values outside the lists.
- **Alternatives considered**: Hard-coded enums (harder to change); a topic maximum (not required by the spec).

Saving is last-write-wins, matching the spec's concurrent-edit edge case.

## R7. Personal key encryption

- **Decision**: AES-256-GCM using Node's `crypto`, with a random 12-byte nonce per encryption, a 16-byte authentication tag, and the account ID as additional authenticated data. The 32-byte encryption key comes from the `API_KEY_ENCRYPTION_KEY` environment variable. Each row stores a `key_version` to allow later rotation.
- **Rationale**: Meets principle III. Binding the ciphertext to the account prevents moving a stored key to another account.
- **Alternatives considered**: Supabase Vault (does not give the application explicit control over the mandated AES-256-GCM scheme); `pgcrypto` (passes plaintext through SQL).

Modules that handle keys import `server-only`. Replacing a key overwrites the row in place, and removing it deletes the row.

## R8. Key validation

- **Decision**: Validate with one minimal `generateContent` request to `gemini-3.5-flash-lite` (configurable through `GEMINI_VALIDATION_MODEL`) with a 1-token output limit and a 4-second timeout. Each account may run at most 5 validations per 10 minutes.

| Provider response | Result |
|-------------------|--------|
| Success | `active` |
| 400 `API_KEY_INVALID`, 401, 403 | `invalid` |
| 429 `RESOURCE_EXHAUSTED` | `quota_exceeded` |
| 5xx, timeout, network error, other | Not saved; learner is asked to retry |

- **Rationale**: A generation request exercises the same quota that AI actions use, which a model-listing request may not.
- **Alternatives considered**: `models.list` (may report a quota-exhausted key as active).

## R9. AI action runner

- **Decision**: A single server-only function, `runAiAction`, is the entry point for every AI feature (FR-036). The caller supplies the account, the origin (`user` or `automatic`), an optional lookup for a saved result, and a function that performs the work with a provided Gemini client. The runner:

1. Returns a saved result without touching quota when one exists.
2. Refuses when the personal key is `invalid`.
3. Tries the personal key when one is configured, including a `quota_exceeded` key so it can recover.
4. Falls back to the master key when there is no personal key or the personal key returns 429.
5. Reserves a free action before calling the master key, commits it on success, and releases it on failure.

- **Rationale**: Centralizes key selection, fallback, and quota so features cannot bypass them.
- **Alternatives considered**: Letting each feature call Gemini directly (quota and key rules would drift).

Other personal-key failures (5xx, timeouts) fail the action without falling back. The result reports whether fallback happened, so features can show a brief notice. Status updates apply only if the stored key has not been replaced in the meantime.

## R10. Structured output validation

- **Decision**: The runner's client exposes `generateStructured`, which requires a Zod schema, requests JSON output, and validates the response. Invalid output is retried at most once and then fails with a controlled error. The whole action counts as one free action.
- **Rationale**: Makes principle V the default path for later features.
- **Alternatives considered**: Leaving validation to each feature (easy to omit).

## R11. Quota accounting

- **Decision**: Use reserve, commit, and release database functions. `reserve_free_action` locks the platform row for the current UTC day and then the account row, checks both limits against used plus reserved counts, and creates a reservation. Reservations expire after 5 minutes so a crashed request cannot hold quota. Limits live in a single-row settings table (defaults 5 and 500).
- **Rationale**: Row locks in a fixed order prevent overspending under concurrency and avoid deadlocks. Keying rows by UTC date resets usage without a scheduled job.
- **Alternatives considered**: Counting after success (concurrent requests could exceed the limit); in-memory counters (not shared across server instances).

## R12. PWA and offline behavior

- **Decision**: Add a web app manifest and a service worker built with `@serwist/turbopack`. The worker precaches the build's static assets and an `/offline` page, and uses network-only for navigations, auth routes, and Server Actions, falling back to `/offline`. Forms check connectivity before submitting and keep non-secret input in component state when offline.
- **Rationale**: Establishes the installable shell required by principle I without caching account data. Later reading features can add their own caches.
- **Alternatives considered**: Serwist's default runtime caching (could cache authenticated responses); `@serwist/next` webpack plugin (Next.js 16 builds with Turbopack).

## R13. Design system

- **Decision**: Define color, type, spacing, and radius tokens in the Tailwind `@theme` block of `src/app/globals.css`, using a warm paper palette with WCAG 2.1 AA contrast. Motion is limited to short transitions and disabled under `prefers-reduced-motion`.
- **Rationale**: Satisfies principle II from the first screen.
- **Alternatives considered**: A prebuilt component kit (adds weight and a conflicting visual style).

## R14. Observability

- **Decision**: Emit structured JSON logs through one logger that accepts only allowlisted fields: event name, account ID, action name, origin, key source, outcome, and duration. Provider errors are reduced to a status code and category before logging.
- **Rationale**: An allowlist keeps keys out of logs more reliably than pattern-based redaction.
- **Alternatives considered**: Logging raw provider errors (risk of leaking request details).

## R15. Testing

- **Decision**: Vitest for unit and integration tests, Playwright for end-to-end tests, and pgTAP through `npx supabase test db` for row-level security. Integration tests run against local Supabase. Gemini is replaced by a fake server in automated tests.
- **Rationale**: Covers the constitution's quality gates without spending AI quota.
- **Alternatives considered**: Mocking the database (would not prove locking or row-level security).
