# Quickstart: Authentication, Onboarding, and AI Settings

## Prerequisites

- Node.js 24 LTS and npm
- Docker, for local Supabase
- A Google AI Studio API key for manual key checks
- Google OAuth client credentials, only to try Google sign-in locally

## Setup

```bash
npm install
npx supabase start
npx supabase db reset
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Value |
|----------|-------|
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` |
| `SUPABASE_URL` | Local API URL from `npx supabase status` |
| `SUPABASE_PUBLISHABLE_KEY` | Local publishable key |
| `SUPABASE_SECRET_KEY` | Local secret key |
| `API_KEY_ENCRYPTION_KEY` | 32 random bytes, base64 |
| `THROTTLE_HASH_SECRET` | 32 random bytes, base64 |
| `GEMINI_MASTER_API_KEY` | Platform Gemini key |
| `GEMINI_VALIDATION_MODEL` | `gemini-3.5-flash-lite` |

Generate a random secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Start the app with `npm run dev` and open http://localhost:3000. Confirmation and reset emails appear in the local mail inbox listed by `npx supabase status`.

## Automated Checks

```bash
npm run typecheck
npm run lint
npm test                 # unit tests
npm run test:integration # against local Supabase with a fake Gemini server
npx supabase test db     # row-level security and function grants
npm run test:e2e         # Playwright
```

All commands should exit successfully.

## Validation Scenarios

1. **Account**: Sign up, follow the confirmation email, sign out, and sign back in. A wrong password shows a generic error. Signing up again with the same email shows the same check-email screen.
2. **Throttling**: Fail sign-in 5 times for one email. The next attempt is refused as rate limited.
3. **Onboarding**: A new account lands on `/onboarding` and cannot open `/settings`. Saving a level, language, and topic opens `/`. Changes made in Settings persist after signing in from another browser.
4. **Personal key**: Save a valid key and see `Active`. Reload and confirm the key is absent from the page source and network responses. Replace it with a random string and see `Invalid Key`. Remove it after confirming.
5. **Free quota**: The integration suite runs 6 simulated actions for a learner with no key. Five succeed and the sixth returns `user_limit` with `resetsAt`. Settings shows `5/5 free AI actions used today`.
6. **Concurrency**: Ten simultaneous simulated actions for one learner produce exactly 5 successes.
7. **Platform limit**: With `platform_daily_limit` set to 1, a second learner's free action returns `platform_limit`, while a learner with an active personal key still succeeds.
8. **Fallback**: A personal key that returns 429 completes the same action on the master key and shows `Quota Exceeded`.
9. **Isolation**: Signed in as one learner, requests for another learner's profile or usage return nothing, and key and quota functions are denied.
10. **Offline**: Run `npm run build && npm start`, load the app, go offline, and submit a form. An offline message appears and non-secret input remains. Cache Storage holds only static assets and `/offline`.

See [contracts/](./contracts/) for interfaces and [data-model.md](./data-model.md) for stored data.
