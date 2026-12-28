import "server-only";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { createAiClient, type AiClient } from "./client";
import { InvalidOutputError, ProviderError } from "./errors";
import { getStoredApiKey, setApiKeyStatus, type ApiKeyStatus } from "./key-store";
import { commitFreeAction, releaseFreeAction, reserveFreeAction, type AiOrigin } from "./quota";

export type { AiClient };

export type AiActionRequest<T> = {
  userId: string;
  action: string;
  origin: AiOrigin;
  findSaved?: () => Promise<T | null>;
  execute: (ai: AiClient) => Promise<T>;
};

export type AiRefusal =
  | "invalid_personal_key"
  | "user_limit"
  | "platform_limit"
  | "provider_unavailable"
  | "invalid_output";

export type AiActionResult<T> =
  | { ok: true; data: T; source: "saved" | "personal" | "free"; fellBack: boolean }
  | { ok: false; reason: AiRefusal; resetsAt?: string };

export async function runAiAction<T>(request: AiActionRequest<T>): Promise<AiActionResult<T>> {
  const started = Date.now();
  const result = await execute(request);
  logger.info({
    event: "ai.action",
    accountId: request.userId,
    action: request.action,
    origin: request.origin,
    keySource: result.ok ? result.source : undefined,
    outcome: result.ok ? "ok" : result.reason,
    durationMs: Date.now() - started,
  });
  return result;
}

async function execute<T>(request: AiActionRequest<T>): Promise<AiActionResult<T>> {
  const saved = await request.findSaved?.();
  if (saved !== null && saved !== undefined) {
    return { ok: true, data: saved, source: "saved", fellBack: false };
  }

  const personal = await getStoredApiKey(request.userId);
  if (!personal) return runOnMasterKey(request, false);
  if (personal.status === "invalid") return { ok: false, reason: "invalid_personal_key" };

  const updateStatus = async (status: ApiKeyStatus) => {
    try {
      await setApiKeyStatus(request.userId, personal.keyId, status);
    } catch {
      logger.warn({ event: "api_key.status", accountId: request.userId, outcome: "unavailable" });
    }
  };

  try {
    const data = await request.execute(createAiClient(personal.reveal()));
    await updateStatus("active");
    return { ok: true, data, source: "personal", fellBack: false };
  } catch (error) {
    if (error instanceof InvalidOutputError) return { ok: false, reason: "invalid_output" };
    if (!(error instanceof ProviderError)) throw error;
    logger.warn({
      event: "ai.provider_error",
      accountId: request.userId,
      action: request.action,
      keySource: "personal",
      category: error.category,
      statusCode: error.statusCode,
    });
    if (error.category === "invalid_key") {
      await updateStatus("invalid");
      return { ok: false, reason: "invalid_personal_key" };
    }
    if (error.category === "unavailable") return { ok: false, reason: "provider_unavailable" };
    await updateStatus("quota_exceeded");
  }
  return runOnMasterKey(request, true);
}

async function runOnMasterKey<T>(request: AiActionRequest<T>, fellBack: boolean): Promise<AiActionResult<T>> {
  const reservation = await reserveFreeAction(request.userId, request.action, request.origin);
  if (!reservation.ok) return { ok: false, reason: reservation.reason, resetsAt: reservation.resetsAt };

  let data: T;
  try {
    data = await request.execute(createAiClient(getEnv().GEMINI_MASTER_API_KEY));
  } catch (error) {
    await releaseFreeAction(reservation.reservationId);
    if (error instanceof InvalidOutputError) return { ok: false, reason: "invalid_output" };
    if (error instanceof ProviderError) {
      logger.warn({
        event: "ai.provider_error",
        accountId: request.userId,
        action: request.action,
        keySource: "free",
        category: error.category,
        statusCode: error.statusCode,
      });
      return { ok: false, reason: "provider_unavailable" };
    }
    throw error;
  }

  await commitFreeAction(reservation.reservationId);
  return { ok: true, data, source: "free", fellBack };
}
