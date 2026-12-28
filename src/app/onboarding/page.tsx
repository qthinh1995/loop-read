import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ProfileForm } from "@/components/profile/profile-form";
import { requireUser } from "@/lib/auth/session";
import { getProfile, getProfileOptions } from "@/lib/profile/repository";

export const metadata: Metadata = { title: "Set up your profile" };

export default async function OnboardingPage() {
  const user = await requireUser("/onboarding");
  if (await getProfile(user.id)) redirect("/");
  const options = await getProfileOptions();

  return (
    <div className="mx-auto flex min-h-dvh max-w-reading flex-col gap-6 px-gutter py-section">
      <header className="flex flex-col gap-2">
        <p className="font-serif text-lg font-semibold">LoopRead</p>
        <h1 className="text-3xl">Tell us about your reading</h1>
        <p className="text-muted">We&apos;ll use this to pick passages for you. You can change it later in Settings.</p>
      </header>
      <main className="card">
        <ProfileForm options={options} mode="onboarding" />
      </main>
      <footer>
        <SignOutButton />
      </footer>
    </div>
  );
}
