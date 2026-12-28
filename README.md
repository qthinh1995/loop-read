# LoopRead

LoopRead is an installable web app for learning English through daily reading. This repository contains the application foundation: accounts, onboarding, personal Gemini keys, and the daily free AI allowance.

## Requirements

- Node.js 24 LTS and npm
- Docker, for local Supabase

## Setup

```bash
npm install
npx supabase start
npx supabase db reset
cp .env.example .env.local
```

Fill in `.env.local` using the output of `npx supabase status`. Generate `API_KEY_ENCRYPTION_KEY` and `THROTTLE_HASH_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Then start the app:

```bash
npm run dev
```

Open http://localhost:3000.

Local Supabase uses ports 55320–55329. Confirmation and reset emails appear in the local inbox at http://127.0.0.1:55324. The seed data includes a confirmed learner: `learner@example.com` / `loopread-dev`.

To try Google sign-in locally, put `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` in `supabase/.env` and restart Supabase.

## Commands

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm start` | Serve the production build |
| `npm run typecheck` | Check TypeScript |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests |
| `npm run test:integration` | Run integration tests against local Supabase |
| `npm run test:e2e` | Build the app and run Playwright tests |
| `npx supabase test db` | Run database tests |

Integration and end-to-end tests need local Supabase running and use a fake Gemini server. Install the browser once with `npx playwright install chromium`, or set `PLAYWRIGHT_CHANNEL=msedge` to use an installed browser.

## Hosted Supabase

When deploying, mirror the auth settings from `supabase/config.toml`:

- Enable email confirmation and set the minimum password length to 8.
- Use the templates in `supabase/templates/` for confirmation and recovery emails.
- Enable IP address forwarding under Authentication > Rate Limits.
- Enable the Google provider and allow `/auth/callback` as a redirect URL.

## Layout

- `src/app`: pages and route handlers
- `src/actions`: Server Actions
- `src/components`: UI components
- `src/lib`: server-side auth, profile, encryption, and AI logic
- `supabase/migrations`: database schema
- `tests`: unit, integration, and end-to-end tests

AI features call `runAiAction` from `src/lib/ai/run-ai-action.ts`. See `specs/001-auth-onboarding-ai-settings/` for the full design.
