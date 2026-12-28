import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ProfileForm } from "@/components/profile/profile-form";
import { ApiKeyForm } from "@/components/settings/api-key-form";
import { UsageCounter } from "@/components/settings/usage-counter";
import { getApiKeyView } from "@/lib/ai/key-store";
import { getUsage } from "@/lib/ai/quota";
import { requireUser } from "@/lib/auth/session";
import { getProfile, getProfileOptions } from "@/lib/profile/repository";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser("/settings");
  const [profile, options, usage, apiKey] = await Promise.all([
    getProfile(user.id),
    getProfileOptions(),
    getUsage(user.id),
    getApiKeyView(user.id),
  ]);
  if (!profile) redirect("/onboarding");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl">Settings</h1>

      <section aria-labelledby="profile-heading" className="card flex flex-col gap-4">
        <h2 id="profile-heading" className="text-xl">
          Learning profile
        </h2>
        <ProfileForm options={options} initial={profile} mode="settings" />
      </section>

      <section aria-labelledby="ai-heading" className="card flex flex-col gap-4">
        <h2 id="ai-heading" className="text-xl">
          AI usage
        </h2>
        <UsageCounter usage={usage} />
        <hr className="border-line" />
        <ApiKeyForm initial={apiKey} />
      </section>

      <section aria-labelledby="account-heading" className="card flex flex-col gap-3">
        <h2 id="account-heading" className="text-xl">
          Account
        </h2>
        <p className="text-muted">Signed in as {user.email}</p>
        <SignOutButton />
      </section>
    </div>
  );
}
