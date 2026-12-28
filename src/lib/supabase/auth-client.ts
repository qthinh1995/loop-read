import "server-only";
import { isIP } from "node:net";
import { headers } from "next/headers";
import { getEnv } from "@/lib/env";
import { createSupabaseServerClient } from "./server";

export async function getClientIp(): Promise<string | null> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  const candidate = forwarded || requestHeaders.get("x-real-ip")?.trim();
  return candidate && isIP(candidate) ? candidate : null;
}

/**
 * Auth-only client that forwards the learner's IP so rate limits apply per learner.
 * Supabase honors `Sb-Forwarded-For` only on requests made with a secret key.
 */
export async function createAuthClient() {
  const ip = await getClientIp();
  const client = await createSupabaseServerClient(
    getEnv().SUPABASE_SECRET_KEY,
    ip ? { "Sb-Forwarded-For": ip } : {},
  );
  return client.auth;
}
