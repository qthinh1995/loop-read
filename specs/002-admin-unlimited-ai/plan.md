# Implementation Plan: Admin Accounts with Unlimited AI Usage

**Branch**: `002-admin-unlimited-ai` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-admin-unlimited-ai/spec.md`

**Depends on**: [001-auth-onboarding-ai-settings](../001-auth-onboarding-ai-settings/plan.md)

## Summary

Add an Admin role that exempts an account from the daily AI limits. Admin membership lives in a private table that only the database owner can change. The existing quota reservation function checks membership on every action and skips the limits for admins, while still recording their usage for display in Settings.

## Technical Context

**Language/Version**: TypeScript 6.0 on Node.js 24 LTS

**Primary Dependencies**: Same as the base feature: Next.js 16, React 19, Tailwind CSS 4, Zod 4, `@supabase/supabase-js`

**Storage**: Supabase Postgres

**Testing**: Vitest, Playwright, pgTAP via `npx supabase test db`

**Target Platform**: Installable PWA; Node.js server runtime

**Project Type**: Web application (PWA)

**Performance Goals**: Role check adds under 5 ms to quota reservation

**Constraints**: Only the product owner can change roles; role is read on every action; admin usage is excluded from platform usage

**Scale/Scope**: One new table, one new column, two new functions, one changed Settings display; a handful of admin accounts

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How this plan complies |
|-----------|--------|------------------------|
| I. Offline-Ready Reading | Pass | No caching changes |
| II. Calm, Legible Reading Interface | Pass | Reuses the existing Settings display and tokens |
| III. Server-Side Protection of API Keys | Pass | Key handling is unchanged; admins cannot see other accounts' keys |
| IV. Cost-Bounded AI Usage | Exception | Admin master-key usage has no daily limit; see Complexity Tracking |
| V. Schema-Validated AI Output | Pass | Admin actions use the same validated runner |
| Technology Stack | Pass | No new technologies |
| Quality Gates | Pass | Existing quota tests remain for learners; new tests cover the exemption and role protection |

**Post-design re-check**: Pass with one justified exception, pending project owner approval.

## Project Structure

### Documentation (this feature)

```text
specs/002-admin-unlimited-ai/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── admin-role.md
└── tasks.md             # Created by /speckit-tasks
```

### Source Code (repository root)

```text
supabase/
├── migrations/          # New migration for admin membership and quota changes
└── tests/               # Role protection tests
src/
├── components/settings/ # Usage counter variant for admins
└── lib/
    ├── logger.ts        # Allow the exempt field
    └── ai/              # Read unlimited and exempt from quota functions
tests/
├── unit/
├── integration/
└── e2e/
```

**Structure Decision**: Extend the existing application layout. No new top-level directories.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Principle IV: master-key usage by admins has no daily limit | The product owner explicitly wants admin accounts without an AI usage limit | A higher fixed limit would still cap admins. Risk is contained because only the database owner can grant the role, admin usage is recorded and logged, and learner limits are unchanged. |

**Approval**: Pending. The project owner must approve this exception, or amend principle IV, before implementation.
