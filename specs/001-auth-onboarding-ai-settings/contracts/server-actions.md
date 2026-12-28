# Server Actions

All inputs are validated with Zod. Every action returns:

```ts
type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: ActionError; fieldErrors?: Record<string, string> };
```

## Auth

| Action | Input | Success | Errors |
|--------|-------|---------|--------|
| `signUp` | `email`, `password` (8+ chars) | Redirect to `/check-email`, whether or not the email exists | `validation`, `rate_limited`, `unavailable` |
| `signIn` | `email`, `password`, `next?` | Redirect to a safe `next` path or `/` | `invalid_credentials`, `email_not_confirmed`, `rate_limited`, `unavailable` |
| `resendConfirmation` | `email` | Neutral success | `validation`, `rate_limited` |
| `requestPasswordReset` | `email` | Neutral success | `validation`, `rate_limited` |
| `updatePassword` | `password` (8+ chars) | Redirect to `/` | `validation`, `unauthenticated` |
| `signInWithGoogle` | none | Redirect to Google | `unavailable` |
| `signOut` | none | Redirect to `/sign-in` | none |

## Learning Profile

| Action | Input | Success | Errors |
|--------|-------|---------|--------|
| `saveProfile` | `targetLevel`, `nativeLanguage`, `topics` (1+ codes) | Saved profile | `validation`, `unauthenticated`, `unavailable` |

Used by both onboarding and Settings. Codes must exist and be active.

## AI Key

```ts
type ApiKeyView =
  | { configured: false }
  | { configured: true; status: "active" | "invalid" | "quota_exceeded" };
```

| Action | Input | Success | Errors |
|--------|-------|---------|--------|
| `saveApiKey` | `apiKey` (1 to 256 chars, no whitespace) | `ApiKeyView` | `validation`, `unauthenticated`, `rate_limited`, `provider_unavailable` |
| `removeApiKey` | none | `{ configured: false }` | `unauthenticated`, `unavailable` |

`provider_unavailable` leaves any stored key unchanged. No response, error, or log contains the key.

## Usage

```ts
type UsageView = {
  used: number;
  limit: number;
  resetsAt: string; // ISO timestamp of the next 00:00 UTC
};
```

`getUsage()` is read on the server when rendering `/settings`. The client formats `resetsAt` in the learner's local time.
