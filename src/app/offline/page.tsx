import type { Metadata } from "next";

export const metadata: Metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-form flex-col justify-center gap-3 px-gutter text-center">
      <h1 className="text-3xl">You&apos;re offline</h1>
      <p className="text-muted">LoopRead needs a connection for this page. Reconnect and try again.</p>
      <p>
        {/* A full navigation lets the browser retry the network request. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="link">
          Try again
        </a>
      </p>
    </main>
  );
}
