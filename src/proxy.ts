import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { sessionCookieOptions } from "@/lib/supabase/server";

const PUBLIC_PATHS = new Set([
  "/sign-in",
  "/sign-up",
  "/check-email",
  "/forgot-password",
  "/offline",
  "/auth/confirm",
  "/auth/callback",
]);

const SIGNED_OUT_ONLY = new Set(["/sign-in", "/sign-up"]);

export async function proxy(request: NextRequest) {
  const env = getEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: sessionCookieOptions(),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, sessionCookieOptions(options));
        }
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  const redirectTo = (target: string) => {
    const redirect = NextResponse.redirect(new URL(target, request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  };

  if (!signedIn && !PUBLIC_PATHS.has(pathname)) {
    // Server Actions answer with `unauthenticated` themselves.
    if (request.method !== "GET" && request.method !== "HEAD") return response;
    return redirectTo(`/sign-in?next=${encodeURIComponent(pathname + search)}`);
  }

  if (signedIn && SIGNED_OUT_ONLY.has(pathname) && request.method === "GET") {
    return redirectTo("/");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|serwist/|icons/|favicon.ico|manifest.webmanifest|robots.txt).*)",
  ],
};
