# UI Routes

| Route | Access | Purpose |
|-------|--------|---------|
| `/sign-in` | Signed out | Email and password sign-in, Continue with Google, links to sign-up and reset |
| `/sign-up` | Signed out | Account creation, Continue with Google |
| `/check-email` | Anyone | Neutral "check your inbox" message with a resend option |
| `/forgot-password` | Signed out | Request a reset link |
| `/reset-password` | Recovery session | Set a new password |
| `/onboarding` | Signed in, no profile | Choose level, native language, and topics |
| `/` | Signed in, profile complete | Home placeholder for later learning features |
| `/settings` | Signed in, profile complete | Learning profile, AI key, usage counter, sign out |
| `/offline` | Anyone | Precached offline page |

## Guards

- Signed-out visitors to protected routes go to `/sign-in?next=<path>`.
- Signed-in learners without a profile go to `/onboarding` from any other protected route.
- Learners with a profile who open `/onboarding` go to `/`.
- Signed-in learners who open `/sign-in` or `/sign-up` go to `/`.
- Every Server Action re-checks the session; route guards are not the only check.

## Auth Route Handlers

| Handler | Input | Outcome |
|---------|-------|---------|
| `GET /auth/confirm` | `token_hash`, `type` (`email` or `recovery`) | Verifies the link. `email` goes to `/` or `/onboarding`; `recovery` goes to `/reset-password`. Invalid or expired links go to `/sign-in?error=link_invalid`. |
| `GET /auth/callback` | `code` or `error` | Exchanges the Google OAuth code and redirects. Cancellation or error returns to `/sign-in`. |

## Settings Display

- Usage: `"{used}/{limit} free AI actions used today"`.
- Key badge: `Active`, `Invalid Key`, or `Quota Exceeded`. The key input is always empty when the page loads.
- Removing a key opens a confirmation dialog.

## Offline

Forms that need a connection show an inline offline message and keep non-secret input. Password and key inputs are never written to storage.
