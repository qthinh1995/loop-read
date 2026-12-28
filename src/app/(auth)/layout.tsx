import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-form flex-col justify-center gap-6 px-gutter py-section">
      <header className="text-center">
        <Link href="/" className="font-serif text-2xl font-semibold">
          LoopRead
        </Link>
        <p className="text-sm text-muted">Learn English through daily reading.</p>
      </header>
      <main className="card flex flex-col gap-5">{children}</main>
    </div>
  );
}
