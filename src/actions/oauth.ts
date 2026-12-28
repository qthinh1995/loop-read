"use server";

import { redirect } from "next/navigation";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { createAuthClient } from "@/lib/supabase/auth-client";
import { fail, type ActionResult } from "./result";

export async function signInWithGoogle(): Promise<ActionResult> {
  const auth = await createAuthClient();
  const { data, error } = await auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: new URL("/auth/callback", getEnv().NEXT_PUBLIC_SITE_URL).toString(),
      skipBrowserRedirect: true,
    },
  });
  if (error || !data.url) {
    logger.error({ event: "auth.google", outcome: "unavailable", statusCode: error?.status });
    return fail("unavailable");
  }
  redirect(data.url);
}
