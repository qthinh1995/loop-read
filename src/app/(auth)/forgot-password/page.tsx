import type { Metadata } from "next";
import Link from "next/link";
import { EmailRequestForm } from "@/components/auth/email-request-form";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-2xl">Reset your password</h1>
      <p className="text-muted">Enter your email and we&apos;ll send you a link to choose a new password.</p>
      <EmailRequestForm kind="reset" />
      <Link href="/sign-in" className="link self-start text-sm">
        Back to sign in
      </Link>
    </>
  );
}
