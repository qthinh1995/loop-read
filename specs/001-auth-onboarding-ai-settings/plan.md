# Implementation Plan: Authentication, Onboarding, and AI Settings

**Branch**: `001-auth-onboarding-ai-settings` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-auth-onboarding-ai-settings/spec.md`

## Summary

Create the LoopRead application foundation: email and Google sign-in, a required onboarding profile, encrypted personal Gemini keys, and a daily free AI allowance. The app is a single Next.js project backed by Supabase Auth and Postgres. All AI work passes through one server-only runner that chooses the personal or master key and reserves quota atomically in Postgres before any master-key call.

## Technical Context

**Language/Version**: TypeScript 6.0 on Node.js 24 LTS

**Primary Dependencies**: Next.js 16 (App Router), React 19, Tailwind CSS 4, Zod 4, `@supabase/supabase-js`, `@supabase/ssr`, `@google/genai`, `@serwist/turbopack`

**Storage**: Supabase Postgres with row-level security; Supabase Auth for accounts

**Testing**: Vitest, Playwright, pgTAP via `npx supabase test db`

**Target Platform**: Installable PWA on current desktop and mobile browsers; Node.js server runtime

**Project Type**: Web application (PWA)

**Performance Goals**: 95% of key checks finish within 5 seconds; quota reservation adds under 100 ms at p95; onboarding and Settings pages load within 2 seconds on a typical mobile connection

**Constraints**: Keys encrypted with AES-256-GCM and never returned to the client; quota enforced server-side before each master-key call; no credentials in client caches; quota day in UTC

**Scale/Scope**: About 8 screens, 10 tables, and 12 database functions; sized for an initial 1,000 learners

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How this plan complies |
|-----------|--------|------------------------|
| I. Offline-Ready Reading | Pass | Manifest and service worker cache static assets and an offline page; forms show offline states; no auth data or keys are cached |
| II. Calm, Legible Reading Interface | Pass | Shared design tokens, AA contrast, reduced-motion support |
| III. Server-Side Protection of API Keys | Pass | AES-256-GCM with unique nonces, encryption key in server config, decryption only in server memory, status-only client responses, allowlisted logging |
| IV. Cost-Bounded AI Usage | Pass | Atomic server-side reservation before master-key calls and clear refusals; TTS caching belongs to the reading feature |
| V. Schema-Validated AI Output | Pass | The shared client validates structured output with Zod and allows one bounded retry |
| Technology Stack | Pass | Next.js, TypeScript, Tailwind CSS, Supabase, Zod |
| Quality Gates | Pass | Tests for key handling, quota enforcement, and output validation; typecheck, lint, and tests required |

**Post-design re-check**: Pass. No violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-auth-onboarding-ai-settings/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── routes.md
│   ├── server-actions.md
│   ├── ai-action.md
│   └── database-functions.md
└── tasks.md             # Created by /speckit-tasks
```

### Source Code (repository root)

```text
package.json
next.config.ts
.env.example
supabase/
├── config.toml
├── migrations/
├── seed.sql
└── tests/               # pgTAP
src/
├── proxy.ts             # Session refresh and route guards
├── app/
│   ├── layout.tsx
│   ├── globals.css      # Design tokens
│   ├── manifest.ts
│   ├── sw.ts            # Service worker
│   ├── serwist/[path]/route.ts
│   ├── (auth)/          # sign-in, sign-up, check-email, forgot-password, reset-password
│   ├── auth/
│   │   ├── confirm/route.ts
│   │   └── callback/route.ts
│   ├── onboarding/
│   ├── (app)/           # home and settings
│   └── offline/
├── actions/             # Server Actions
├── components/
│   ├── ui/
│   ├── auth/
│   ├── profile/
│   └── settings/
└── lib/
    ├── env.ts
    ├── logger.ts
    ├── supabase/        # Server and privileged clients
    ├── auth/            # Session, guards, throttling
    ├── profile/
    ├── crypto/          # AES-256-GCM
    └── ai/              # Key store, validation, quota, runner
tests/
├── unit/
├── integration/
├── e2e/
└── fakes/               # Fake Gemini server
```

**Structure Decision**: A single Next.js application at the repository root, with database schema in `supabase/`. Later features extend the same layout.

## Complexity Tracking

No constitution violations.
