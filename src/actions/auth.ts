"use server";

import type { AuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { safeRedirect } from "@/lib/auth/redirect";
import {
  emailSchema,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
  type EmailInput,
  type SignInInput,
  type SignUpInput,
  type UpdatePasswordInput,
} from "@/lib/auth/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { clearThrottle, isThrottled, recordThrottleEvent } from "@/lib/auth/throttle";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { createAuthClient, getClientIp } from "@/lib/supabase/auth-client";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, ok, validationFailure, type ActionResult } from "./result";

function isRateLimited(error: AuthError) {
  return error.status === 429 || error.code?.startsWith("over_") === true;
}

function isUnavailable(error: AuthError) {
  return !error.status || error.status >= 500;
}

function confirmUrl() {
  return new URL("/auth/confirm", getEnv().NEXT_PUBLIC_SITE_URL).toString();
}

export async function signUp(input: SignUpInput): Promise<ActionResult> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const auth = await createAuthClient();
  const { error } = await auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { emailRedirectTo: confirmUrl() },
  });
  if (error) {
    if (isRateLimited(error)) return fail("rate_limited");
    if (isUnavailable(error)) {
      logger.error({ event: "auth.sign_up", outcome: "unavailable", statusCode: error.status });
      return fail("unavailable");
    }
    if (error.code === "weak_password") {
      return fail("validation", { password: "Choose a stronger password." });
    }
    if (error.code === "email_address_invalid") {
      return fail("validation", { email: "Enter a valid email address." });
    }
  }
  redirect("/check-email");
}

export async function signIn(input: SignInInput): Promise<ActionResult> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { email, password, next } = parsed.data;

  const ip = (await getClientIp()) ?? "unknown";
  try {
    const [emailBlocked, ipBlocked] = await Promise.all([
      isThrottled("sign_in_email", email),
      isThrottled("sign_in_ip", ip),
    ]);
    if (emailBlocked || ipBlocked) return fail("rate_limited");

    const auth = await createAuthClient();
    const { error } = await auth.signInWithPassword({ email, password });
    if (error) {
      if (error.code === "email_not_confirmed") return fail("email_not_confirmed");
      if (isRateLimited(error)) return fail("rate_limited");
      if (isUnavailable(error)) {
        logger.error({ event: "auth.sign_in", outcome: "unavailable", statusCode: error.status });
        return fail("unavailable");
      }
      await Promise.all([
        recordThrottleEvent("sign_in_email", email),
        recordThrottleEvent("sign_in_ip", ip),
      ]);
      return fail("invalid_credentials");
    }
    await clearThrottle("sign_in_email", email);
  } catch {
    logger.error({ event: "auth.sign_in", outcome: "unavailable" });
    return fail("unavailable");
  }
  redirect(safeRedirect(next));
}

export async function resendConfirmation(input: EmailInput): Promise<ActionResult> {
  const parsed = emailSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const auth = await createAuthClient();
  const { error } = await auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: confirmUrl() },
  });
  if (error && isRateLimited(error) && error.code !== "over_email_send_rate_limit") {
    return fail("rate_limited");
  }
  return ok();
}

export async function requestPasswordReset(input: EmailInput): Promise<ActionResult> {
  const parsed = emailSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const auth = await createAuthClient();
  const { error } = await auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: confirmUrl(),
  });
  if (error && isRateLimited(error) && error.code !== "over_email_send_rate_limit") {
    return fail("rate_limited");
  }
  return ok();
}

export async function updatePassword(input: UpdatePasswordInput): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("unauthenticated");
  const parsed = updatePasswordSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") {
      return fail("validation", { password: "Choose a password you haven't used for this account." });
    }
    if (error.code === "weak_password") {
      return fail("validation", { password: "Choose a stronger password." });
    }
    if (isRateLimited(error)) return fail("rate_limited");
    if (error.status === 401 || error.status === 403) return fail("unauthenticated");
    logger.error({ event: "auth.update_password", accountId: user.id, outcome: "unavailable" });
    return fail("unavailable");
  }
  redirect("/");
}

export async function signOut(): Promise<ActionResult> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/sign-in");
}
