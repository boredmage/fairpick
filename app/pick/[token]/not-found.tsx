export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-5 bg-neutral-50">
      <div className="card max-w-sm text-center">
        <div className="text-4xl mb-2">🔗</div>
        <h1 className="text-xl font-semibold tracking-tight">
          Invite link not recognised
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          This link isn&apos;t valid — it may have been mistyped or the group
          was deleted. Ask your admin for a fresh link.
        </p>
      </div>
    </main>
  );
}
