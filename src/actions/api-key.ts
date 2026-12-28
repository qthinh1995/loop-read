"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { deleteApiKey, putApiKey, type ApiKeyView } from "@/lib/ai/key-store";
import { validateApiKey } from "@/lib/ai/validate-key";
import { getCurrentUser } from "@/lib/auth/session";
import { isThrottled, recordThrottleEvent } from "@/lib/auth/throttle";
import { logger } from "@/lib/logger";
import { fail, ok, validationFailure, type ActionResult } from "./result";

const saveApiKeySchema = z.object({
  apiKey: z
    .string({ error: "Enter your API key." })
    .trim()
    .min(1, "Enter your API key.")
    .max(256, "API keys are 256 characters or fewer.")
    .regex(/^\S+$/, "API keys can't contain spaces.")
    .regex(/^[\x21-\x7e]+$/, "Enter a valid API key."),
});

export async function saveApiKey(input: { apiKey: string }): Promise<ActionResult<ApiKeyView>> {
  const user = await getCurrentUser();
  if (!user) return fail("unauthenticated");
  const parsed = saveApiKeySchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { apiKey } = parsed.data;
  const started = Date.now();

  try {
    if (await isThrottled("key_check", user.id)) return fail("rate_limited");
    await recordThrottleEvent("key_check", user.id);

    const status = await validateApiKey(apiKey);
    logger.info({
      event: "api_key.check",
      accountId: user.id,
      outcome: status,
      durationMs: Date.now() - started,
    });
    if (status === "unavailable") return fail("provider_unavailable");

    await putApiKey(user.id, apiKey, status);
    revalidatePath("/settings");
    return ok({ configured: true, status });
  } catch {
    logger.error({ event: "api_key.save", accountId: user.id, outcome: "unavailable" });
    return fail("unavailable");
  }
}

export async function removeApiKey(): Promise<ActionResult<ApiKeyView>> {
  const user = await getCurrentUser();
  if (!user) return fail("unauthenticated");
  try {
    await deleteApiKey(user.id);
    logger.info({ event: "api_key.remove", accountId: user.id, outcome: "ok" });
    revalidatePath("/settings");
    return ok({ configured: false });
  } catch {
    logger.error({ event: "api_key.remove", accountId: user.id, outcome: "unavailable" });
    return fail("unavailable");
  }
}
