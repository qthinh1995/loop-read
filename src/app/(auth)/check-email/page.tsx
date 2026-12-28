import type { Metadata } from "next";
import Link from "next/link";
import { EmailRequestForm } from "@/components/auth/email-request-form";

export const metadata: Metadata = { title: "Check your email" };

export default function CheckEmailPage() {
  return (
    <>
      <h1 className="text-2xl">Check your email</h1>
      <p className="text-muted">
        If this address can be used for a new account, we&apos;ve sent a confirmation link. Open it to
        finish signing up.
      </p>
      <EmailRequestForm kind="confirmation" />
      <Link href="/sign-in" className="link self-start text-sm">
        Back to sign in
      </Link>
    </>
  );
}
