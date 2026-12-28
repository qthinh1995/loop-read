import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getEnv } from "@/lib/env";

let adminClient: SupabaseClient | undefined;

/** Privileged client. Callers must pass an account ID taken from a verified session. */
export function getAdminClient(): SupabaseClient {
  if (!adminClient) {
    const env = getEnv();
    adminClient = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return adminClient;
}

export class DatabaseError extends Error {
  constructor(operation: string, code?: string) {
    super(`Database operation ${operation} failed${code ? ` (${code})` : ""}`);
    this.name = "DatabaseError";
  }
}

export async function adminRpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await getAdminClient().rpc(fn, args);
  if (error) throw new DatabaseError(fn, error.code);
  return data as T;
}
