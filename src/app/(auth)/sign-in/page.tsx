import type { Metadata } from "next";
import Link from "next/link";
import { GoogleButton } from "@/components/auth/google-button";
import { SignInForm } from "@/components/auth/sign-in-form";
import { Notice } from "@/components/ui/field";
import { safeRedirect } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  link_invalid: "That link is invalid or has expired.",
  oauth_failed: "Google sign-in didn't finish. Please try again.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; error?: string | string[] }>;
}) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? safeRedirect(params.next) : undefined;
  const error = typeof params.error === "string" ? ERRORS[params.error] : undefined;

  return (
    <>
      <h1 className="text-2xl">Sign in</h1>
      {error && <Notice tone="error">{error}</Notice>}
      <GoogleButton />
      <SignInForm next={next} />
      <div className="flex flex-col gap-2 text-sm">
        <Link href="/forgot-password" className="link self-start">
          Forgot your password?
        </Link>
        <p className="text-muted">
          New to LoopRead?{" "}
          <Link href="/sign-up" className="link">
            Create an account
          </Link>
        </p>
      </div>
    </>
  );
}
