import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage() {
  await requireUser("/reset-password");
  return (
    <>
      <h1 className="text-2xl">Choose a new password</h1>
      <ResetPasswordForm />
    </>
  );
}
