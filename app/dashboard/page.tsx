import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Dashboard — Tessera",
};

export default function Dashboard() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center text-neutral-900">
      <h1 className="font-display text-4xl">Dashboard</h1>
      <p className="text-neutral-600">Coming soon.</p>
      <Link href="/" className="underline underline-offset-4">
        Back to home
      </Link>
    </main>
  );
}
