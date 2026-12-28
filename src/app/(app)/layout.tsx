import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getProfile } from "@/lib/profile/repository";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  if (!(await getProfile(user.id))) redirect("/onboarding");
  return (
    <div className="mx-auto flex min-h-dvh max-w-reading flex-col px-gutter">
      <header className="flex items-center justify-between border-b border-line py-4">
        <Link href="/" className="font-serif text-xl font-semibold">
          LoopRead
        </Link>
        <nav aria-label="Main" className="flex gap-4 text-sm">
          <Link href="/" className="link">
            Home
          </Link>
          <Link href="/settings" className="link">
            Settings
          </Link>
        </nav>
      </header>
      <main className="flex-1 py-section">{children}</main>
    </div>
  );
}
