import type { NextRequest } from "next/server";
import { safeRedirect } from "@/lib/auth/redirect";
import { createAuthClient } from "@/lib/supabase/auth-client";

function redirectTo(path: string) {
  return new Response(null, {
    status: 303,
    headers: { Location: path, "Cache-Control": "private, no-store" },
  });
}

const FAILED = "/sign-in?error=oauth_failed";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const providerError = params.get("error");
  if (providerError) return redirectTo(providerError === "access_denied" ? "/sign-in" : FAILED);

  const code = params.get("code");
  if (!code) return redirectTo(FAILED);

  const auth = await createAuthClient();
  const { error } = await auth.exchangeCodeForSession(code);
  if (error) return redirectTo(FAILED);

  return redirectTo(safeRedirect(params.get("next")));
}
