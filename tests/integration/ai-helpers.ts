import { z } from "zod";
import type { AiClient } from "@/lib/ai/client";
import { FAKE_GEMINI_PORT } from "../setup/local-env";
import { startFakeGemini } from "../fakes/gemini";
import { sql } from "./helpers";

export const answerSchema = z.object({ answer: z.string() });

export function simulate(ai: AiClient) {
  return ai.generateStructured({ model: "test-model", prompt: "Simulate", schema: answerSchema });
}

export function startGemini() {
  return startFakeGemini(FAKE_GEMINI_PORT);
}

export async function resetQuota(limits: { user?: number; platform?: number } = {}) {
  await sql("delete from private.ai_reservations");
  await sql("delete from private.ai_platform_usage_daily");
  await sql("delete from public.ai_usage_daily");
  await sql("update private.ai_quota_settings set user_daily_limit = $1, platform_daily_limit = $2", [
    limits.user ?? 5,
    limits.platform ?? 500,
  ]);
}

export async function usedToday(userId: string): Promise<number> {
  const rows = await sql<{ used: number }>(
    "select used from public.ai_usage_daily where user_id = $1 and quota_day = (now() at time zone 'utc')::date",
    [userId],
  );
  return rows[0]?.used ?? 0;
}
