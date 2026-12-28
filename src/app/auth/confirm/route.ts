import type { NextRequest } from "next/server";
import { createAuthClient } from "@/lib/supabase/auth-client";

function redirectTo(path: string) {
  return new Response(null, {
    status: 303,
    headers: { Location: path, "Cache-Control": "private, no-store" },
  });
}

export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  if (!tokenHash || (type !== "email" && type !== "recovery")) {
    return redirectTo("/sign-in?error=link_invalid");
  }

  const auth = await createAuthClient();
  const { error } = await auth.verifyOtp({ token_hash: tokenHash, type });
  if (error) return redirectTo("/sign-in?error=link_invalid");

  // The app layout sends learners without a profile on to onboarding.
  return redirectTo(type === "recovery" ? "/reset-password" : "/");
}
