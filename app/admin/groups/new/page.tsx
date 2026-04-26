"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NewGroupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/admin/groups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Could not create group.");
      return;
    }
    const { id } = await res.json();
    router.push(`/admin/groups/${id}`);
    router.refresh();
  }

  return (
    <main className="min-h-screen px-5 py-10 max-w-lg mx-auto w-full bg-neutral-50">
      <Link
        href="/admin/dashboard"
        className="text-sm text-neutral-600 hover:text-neutral-900 inline-flex items-center gap-1.5"
      >
        <svg
          width={18}
          height={18}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M0 0h24v24H0z" stroke="none" />
          <path d="M5 12h14M5 12l6 6m-6-6 6-6" />
        </svg>
        <span>Back to groups</span>
      </Link>
      <h1 className="mt-5 text-3xl font-semibold tracking-tight">New group</h1>
      <p className="mt-1 text-sm text-neutral-600">
        Give your group a name. You&apos;ll add members next.
      </p>

      <form onSubmit={onSubmit} className="mt-6 card space-y-5">
        <div>
          <label className="label" htmlFor="name">Group name</label>
          <input
            id="name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Team Draw 2026"
            required
            maxLength={80}
            autoFocus
          />
        </div>

        <div className="rounded-lg bg-neutral-50 border border-neutral-200 p-3.5 text-xs text-neutral-600 leading-relaxed">
          The number of turns will automatically match the number of members
          you add. If you start picking with 8 members, there will be 8 turn
          numbers (1-8).
        </div>

        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
        <button className="btn-primary w-full" disabled={loading}>
          {loading ? "Creating…" : "Create group"}
        </button>
      </form>
    </main>
  );
}
