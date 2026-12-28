import "server-only";
import { getEnv } from "@/lib/env";
import { createAiClient } from "./client";
import { classifyProviderError } from "./errors";
import type { ApiKeyStatus } from "./key-store";

export type KeyCheckResult = ApiKeyStatus | "unavailable";

export async function validateApiKey(
  apiKey: string,
  options: { baseUrl?: string; timeoutMs?: number } = {},
): Promise<KeyCheckResult> {
  const client = createAiClient(apiKey, { baseUrl: options.baseUrl, timeoutMs: options.timeoutMs ?? 4_000 });
  try {
    await client.generateRaw({
      model: getEnv().GEMINI_VALIDATION_MODEL,
      contents: "Hi",
      config: { maxOutputTokens: 1 },
    });
    return "active";
  } catch (error) {
    switch (classifyProviderError(error).category) {
      case "invalid_key":
        return "invalid";
      case "quota":
        return "quota_exceeded";
      default:
        return "unavailable";
    }
  }
}
