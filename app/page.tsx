"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Landing() {
  const router = useRouter();
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState("");

  async function handleSeed() {
    setSeeding(true);
    setError("");
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/portal/${data.customerId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Seeding failed");
      setSeeding(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm text-center">
        <p className="text-xs font-semibold tracking-widest text-zinc-400 uppercase mb-2">
          Tire Rack
        </p>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-2">
          Invoicing Demo
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-8">
          Seed a dealer account in Stripe to start the demo.
        </p>

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400 mb-4">{error}</p>
        )}

        <button
          onClick={handleSeed}
          disabled={seeding}
          className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-50 px-4 py-3 text-sm font-semibold text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed mb-4"
        >
          {seeding ? "Setting up…" : "Set Up Demo Data"}
        </button>

        <a
          href="/create"
          className="block text-sm text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
        >
          Or create a new invoice manually →
        </a>
      </div>
    </div>
  );
}
