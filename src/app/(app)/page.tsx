import Link from "next/link";

export default function HomePage() {
  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-3xl">Welcome to LoopRead</h1>
      <p className="text-muted">Your daily reading will appear here soon.</p>
      <p>
        <Link href="/settings" className="link">
          Open Settings
        </Link>
      </p>
    </section>
  );
}
