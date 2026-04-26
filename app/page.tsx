import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="min-h-screen flex flex-col bg-white text-neutral-900 overflow-hidden relative">
      {/* Subtle minimalist background pattern */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: "radial-gradient(#000 1px, transparent 1px)",
          backgroundSize: "24px 24px"
        }}
      />

      <header className="px-5 sm:px-10 py-5 flex items-center justify-between border-b border-neutral-200 bg-white/80 backdrop-blur-md relative z-10">
        <div className="flex items-center gap-3">
          <img src="/logo.svg" alt="FairPick Logo" className="w-8 h-8 drop-shadow-sm" />
          <span className="font-bold tracking-tight text-xl">FairPick</span>
        </div>
        <Link
          href="/admin/login"
          className="text-sm font-medium text-neutral-500 hover:text-neutral-900 transition-colors inline-flex items-center gap-2"
        >
          <span>Admin sign in</span>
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
            <path d="M5 12h14m-6 6 6-6m-6-6 6 6" />
          </svg>
        </Link>
      </header>

      <section className="flex-1 px-5 sm:px-10 py-20 sm:py-32 max-w-5xl mx-auto w-full relative z-10 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-neutral-100 border border-neutral-200 text-sm font-semibold text-neutral-600 mb-8 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-neutral-900 animate-pulse" />
          Fair · Random · Provable
        </div>

        <h1 className="text-5xl sm:text-7xl font-bold tracking-tight leading-[1.1] text-neutral-950">
          Provable random picking <br className="hidden sm:block" />
          <span className="text-neutral-400">
            for any group.
          </span>
        </h1>

        <p className="mt-8 text-neutral-600 text-lg sm:text-xl leading-relaxed max-w-2xl font-medium">
          The admin adds members and starts a session. Each person draws a unique random number through a private link. No duplicates. No favouritism. No arguments.
        </p>

        <div className="mt-12 flex flex-col sm:flex-row items-center gap-4">
          <Link href="/admin/signup" className="flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold bg-neutral-950 text-white hover:bg-neutral-800 transition-all shadow-[0_2px_8px_0_rgba(0,0,0,0.08)]">
            Create admin account
          </Link>
          <Link href="/admin/login" className="flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold bg-white text-neutral-900 hover:bg-neutral-50 border border-neutral-200 transition-all shadow-sm">
            I already have an account
          </Link>
        </div>

        <div className="mt-24 grid gap-6 sm:grid-cols-3 text-left w-full">
          <Feature
            icon={
              <svg className="w-6 h-6 text-neutral-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            }
            title="Admin sets up"
            body="Create a group, add members by name. Each member gets a private invite link you can share on WhatsApp."
          />
          <Feature
            icon={
              <svg className="w-6 h-6 text-neutral-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
            }
            title="Random draw, atomic"
            body="Every pick is a random draw claimed at the database level. Two people tapping together can never land on the same number."
          />
          <Feature
            icon={
              <svg className="w-6 h-6 text-neutral-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            }
            title="Reveal when ready"
            body="Members see their own number immediately. Everyone else's names stay hidden until the admin ends the session."
          />
        </div>
      </section>

      <footer className="px-5 sm:px-10 py-8 text-center text-sm text-neutral-500 border-t border-neutral-200 relative z-10 bg-white">
        <div className="flex items-center justify-center gap-2 mb-2">
          <img src="/logo.svg" alt="FairPick" className="w-5 h-5 opacity-40 grayscale" />
          <span className="font-semibold">FairPick</span>
        </div>
        <p>Built for your group. Self-host it.</p>
      </footer>
    </main>
  );
}

function Feature({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="relative group rounded-2xl border border-neutral-200 bg-white p-8 hover:border-neutral-300 transition-all shadow-sm hover:shadow-md overflow-hidden">
      <div className="relative z-10">
        <div className="mb-6 inline-flex items-center justify-center w-12 h-12 rounded-xl bg-neutral-100 border border-neutral-200">
          {icon}
        </div>
        <h3 className="font-bold text-neutral-900 text-xl">{title}</h3>
        <p className="mt-3 text-neutral-600 leading-relaxed font-medium">{body}</p>
      </div>
    </div>
  );
}
