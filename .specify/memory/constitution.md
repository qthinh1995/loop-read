<!--
Sync Impact Report
Version change: (unfilled template) -> 1.0.0
Rationale: Initial ratification of the LoopRead constitution.
Modified principles (template placeholders replaced):
  - Principle 1 -> I. Offline-Ready Reading
  - Principle 2 -> II. Calm, Legible Reading Interface
  - Principle 3 -> III. Server-Side Protection of API Keys (NON-NEGOTIABLE)
  - Principle 4 -> IV. Cost-Bounded AI Usage
  - Principle 5 -> V. Schema-Validated AI Output (NON-NEGOTIABLE)
Added sections:
  - Technology Stack
  - Quality Gates
Removed sections: none
Follow-up TODOs: none
-->

# LoopRead Constitution

## Core Principles

### I. Offline-Ready Reading
LoopRead is an AI-powered English learning Progressive Web App built around daily reading.

- The application MUST be installable as a PWA and MUST use offline-ready caching for its
  app shell and static assets.
- Reading passages and TTS audio that a learner has already loaded MUST remain available
  offline from the device cache.
- Features that require a network connection MUST show a clear offline state when the
  connection is unavailable.
- Client-side caches MUST NOT store API keys, authentication secrets, or other credentials.

Rationale: Daily reading practice depends on reliable access, including on unstable or
absent connections.

### II. Calm, Legible Reading Interface
The interface follows a warm editorial, paper-minimalist aesthetic.

- Colors, typography, and spacing MUST come from shared design tokens that express a warm,
  paper-like palette and calm editorial typography.
- Daily reading passages MUST be the visual focus of the reading screen. Surrounding
  controls MUST remain minimal and MUST NOT compete with the passage.
- Passage text MUST meet WCAG 2.1 AA contrast, use a readable body size and line spacing,
  and keep a comfortable line length across mobile and desktop viewports.
- Decorative effects and motion MUST be restrained and MUST respect the learner's
  reduced-motion preference.

Rationale: A quiet, highly legible page reduces visual fatigue and keeps attention on the
English text.

### III. Server-Side Protection of API Keys (NON-NEGOTIABLE)
User-provided Gemini API keys are treated as secrets throughout their lifecycle.

- User-provided Gemini API keys MUST be encrypted on the server with AES-256-GCM before
  storage, using a unique nonce for each encryption.
- The encryption key MUST be held only in server-side configuration and MUST NOT be
  exposed to the client or stored alongside the encrypted keys.
- Keys MUST be decrypted strictly in server memory and only for outbound API calls.
  Plaintext keys MUST NOT be persisted.
- API keys MUST NOT be written to logs, error reports, analytics, or traces.
- After saving, an API key MUST NOT be returned to the client in any response. The client
  MAY be told whether a key is configured.
- The managed master key MUST likewise remain server-side and MUST NOT be logged or
  returned to the client.

Rationale: Leaked API keys expose learners and the project to unauthorized use and
unexpected charges.

### IV. Cost-Bounded AI Usage
Paid AI operations are reused where possible and limited where shared.

- Every generated TTS audio file MUST be cached in object storage, keyed per reading ID.
- Before generating TTS audio, the server MUST check for an existing cached file for that
  reading ID and reuse it when present. Replays MUST NOT trigger a new billable generation.
- Concurrent requests for the same reading ID MUST be deduplicated so that only one
  generation is billed.
- Usage of the managed free-quota master key MUST be subject to a daily rate limit that is
  enforced on the server before each outbound request.
- Requests that exceed the daily limit MUST be rejected with a clear message to the learner.

Rationale: Reusing generated audio and bounding shared quota keeps operating costs
predictable.

### V. Schema-Validated AI Output (NON-NEGOTIABLE)
Model output is untrusted until it has been validated.

- Every AI prompt handler MUST define a Zod schema for its structured JSON output.
- Every handler MUST validate the model's output against that schema before the output is
  saved to the database or rendered to the learner.
- Output that fails validation MUST be rejected. It MUST NOT be persisted or rendered, and
  the handler MUST return a controlled error or perform a bounded retry.

Rationale: Schema validation prevents malformed or unexpected model responses from
corrupting stored data or breaking the reading experience.

## Technology Stack

- The application MUST be built with Next.js using the App Router and TypeScript.
- Styling MUST use Tailwind CSS.
- Supabase MUST provide the backend services: PostgreSQL for relational data, Supabase Auth
  for authentication, and Supabase Storage for object storage, including cached TTS audio.
- Offline-ready PWA caching MUST be implemented as part of the application.
- Zod MUST be used to validate structured AI output.
- Replacing any of these technologies requires an amendment to this constitution.

## Quality Gates

- Every AI prompt handler MUST have automated tests covering valid output and invalid
  output, confirming that invalid output is neither saved nor rendered.
- API key handling MUST have automated tests confirming that stored keys are encrypted and
  that saved keys are absent from client responses and logs.
- TTS generation MUST have automated tests confirming that a replay reuses the cached audio
  without a new generation call.
- Master-key usage MUST have automated tests confirming that requests beyond the daily
  limit are rejected before an outbound call is made.
- Type checking, linting, and the automated test suite MUST pass before changes are merged.

## Governance

- This constitution supersedes other project practices. Specs, plans, and tasks MUST comply
  with it.
- Amendments MUST be proposed as a documented change to this file that explains the reason
  for the change and its impact on existing work, and MUST be approved by the project owner
  before adoption. Amendments that invalidate existing behavior MUST include a migration
  plan.
- The constitution uses semantic versioning (MAJOR.MINOR.PATCH). MAJOR covers removals or
  incompatible redefinitions of principles or governance. MINOR covers new principles or
  sections and materially expanded guidance. PATCH covers clarifications and wording fixes.
  Each amendment MUST update the version and the Last Amended date.
- Every feature plan and pull request MUST be reviewed for compliance with these principles.
  Any exception MUST be explicitly justified in the plan and approved by the project owner.

**Version**: 1.0.0 | **Ratified**: 2026-12-28 | **Last Amended**: 2026-12-28
