"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ToastProvider } from "./Toast";

export function AdminShell({
  email,
  children,
}: {
  email: string;
  children: React.ReactNode;
}) {
  const router = useRouter();

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <ToastProvider>
    <div className="min-h-screen flex flex-col bg-neutral-50">
      <header className="bg-white/70 backdrop-blur border-b border-neutral-200 px-5 sm:px-8 py-3 flex items-center justify-between gap-3 sticky top-0 z-10">
        <Link
          href="/admin/dashboard"
          className="flex items-center gap-2 min-w-0"
        >
          <img src="/logo.svg" alt="FairPick Logo" className="w-6 h-6 shrink-0" />
          <span className="font-semibold tracking-tight truncate">FairPick</span>
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden sm:inline text-neutral-500 truncate max-w-[220px]">
            {email}
          </span>
          <button
            onClick={logout}
            className="text-neutral-700 hover:text-neutral-900"
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="flex-1 px-5 sm:px-8 py-6 sm:py-10 max-w-4xl w-full mx-auto">
        {children}
      </main>
    </div>
    </ToastProvider>
  );
}
