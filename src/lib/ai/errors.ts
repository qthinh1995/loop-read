export type ProviderErrorCategory = "invalid_key" | "quota" | "unavailable";

/** Sanitized provider failure. The original message is dropped because it may echo request data. */
export class ProviderError extends Error {
  constructor(
    readonly category: ProviderErrorCategory,
    readonly statusCode?: number,
  ) {
    super(`AI provider error: ${category}${statusCode ? ` (${statusCode})` : ""}`);
    this.name = "ProviderError";
  }
}

export class InvalidOutputError extends Error {
  constructor() {
    super("AI output failed schema validation");
    this.name = "InvalidOutputError";
  }
}

export function classifyProviderError(error: unknown): ProviderError {
  if (error instanceof ProviderError) return error;
  const candidate = (error ?? {}) as { status?: unknown; message?: unknown };
  const status = typeof candidate.status === "number" ? candidate.status : undefined;
  const message = typeof candidate.message === "string" ? candidate.message : "";

  if (status === 401 || status === 403) return new ProviderError("invalid_key", status);
  if (status === 400 && /API_KEY_INVALID|API key not valid|API_KEY_EXPIRED/i.test(message)) {
    return new ProviderError("invalid_key", status);
  }
  if (status === 429) return new ProviderError("quota", status);
  return new ProviderError("unavailable", status);
}
