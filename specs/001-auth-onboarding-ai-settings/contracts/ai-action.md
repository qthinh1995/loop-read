# AI Action Runner

Server-only module `src/lib/ai/run-ai-action.ts`. This is the only way AI features reach Gemini.

```ts
type AiActionRequest<T> = {
  userId: string;
  action: string;                      // e.g. "dictionary.lookup"
  origin: "user" | "automatic";
  findSaved?: () => Promise<T | null>; // checked first; a hit costs nothing
  execute: (ai: AiClient) => Promise<T>;
};

type AiClient = {
  generateStructured<S extends ZodType>(input: {
    model: string;
    prompt: string;
    schema: S;
  }): Promise<z.infer<S>>;
  generateRaw(input: GenerateContentParameters): Promise<GenerateContentResponse>;
};

type AiActionResult<T> =
  | { ok: true; data: T; source: "saved" | "personal" | "free"; fellBack: boolean }
  | { ok: false; reason: AiRefusal; resetsAt?: string };

type AiRefusal =
  | "invalid_personal_key"
  | "user_limit"
  | "platform_limit"
  | "provider_unavailable"
  | "invalid_output";
```

## Behavior

| Situation | Result |
|-----------|--------|
| `findSaved` returns a value | `source: "saved"`, no quota change |
| Personal key is `invalid` | `invalid_personal_key` |
| Personal key succeeds | `source: "personal"`, status set to `active` |
| Personal key returns 429 | Status set to `quota_exceeded`; `execute` reruns on the master key with `fellBack: true` |
| Personal key is rejected as invalid | Status set to `invalid`; `invalid_personal_key` |
| No personal key | Runs on the master key, `source: "free"` |
| Master-key run, limit reached | `user_limit` or `platform_limit` with `resetsAt`; no provider call |
| Master key returns 429 or 5xx, or times out | Reservation released; `provider_unavailable` |
| Output fails its schema twice | Reservation released; `invalid_output` |
| `execute` throws any other error | Reservation released; error rethrown |

## Caller Rules

- `userId` for `origin: "user"` must come from the verified session, never from client input.
- `origin: "automatic"` is used only by trusted server jobs.
- `execute` must not persist results or cause side effects, because it may run twice. Callers persist the returned `data`.
- `generateRaw` is reserved for non-JSON output such as audio.
- `AiClient` never exposes the underlying key.
- Features show `resetsAt` in local time and may show a brief notice when `fellBack` is true.
