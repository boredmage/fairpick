import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminShell } from "@/components/AdminShell";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const admin = await requireAdminPage();
  const groups = await prisma.group.findMany({
    where: { adminId: admin.id },
    include: {
      _count: { select: { members: true } },
      members: { select: { pickedNumber: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AdminShell email={admin.email}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Your groups
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Create a group, add members, open picking when everyone&apos;s ready.
          </p>
        </div>
        <Link href="/admin/groups/new" className="btn-primary shrink-0">
          <svg
            width={18}
            height={18}
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M0 0h24v24H0z" fill="none" />
            <path d="M12 4a1 1 0 0 1 1 1v6h6a1 1 0 0 1 0 2h-6v6a1 1 0 0 1-2 0v-6H5a1 1 0 0 1 0-2h6V5a1 1 0 0 1 1-1" />
          </svg>
          <span>New group</span>
        </Link>
      </div>

      {groups.length === 0 ? (
        <div className="card mt-8 text-center">
          <div className="text-4xl mb-2">📇</div>
          <h3 className="font-semibold">No groups yet</h3>
          <p className="mt-1 text-sm text-neutral-600">
            Start by creating your first savings group.
          </p>
          <Link
            href="/admin/groups/new"
            className="btn-primary mt-5 inline-flex"
          >
            Create your first group
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {groups.map((g) => {
            const picked = g.members.filter(
              (m) => m.pickedNumber !== null
            ).length;
            const allPicked =
              g._count.members > 0 && picked === g._count.members;
            const status = g.pickingOpen
              ? allPicked
                ? { label: "All picked — ready to end", kind: "warn" as const }
                : { label: "Picking open", kind: "accent" as const }
              : picked > 0
                ? { label: "Session ended", kind: "neutral" as const }
                : { label: "Not started", kind: "neutral" as const };
            return (
              <li key={g.id}>
                <Link
                  href={`/admin/groups/${g.id}`}
                  className="card block transition hover:border-neutral-300"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold tracking-tight truncate">
                          {g.name}
                        </span>
                        <span
                          className={
                            status.kind === "accent"
                              ? "pill-accent"
                              : status.kind === "warn"
                                ? "pill-warn"
                                : "pill-neutral"
                          }
                        >
                          {status.label}
                        </span>
                      </div>
                      <div className="text-sm text-neutral-600 mt-1.5">
                        <span className="kbd">
                          {picked}/{g._count.members || g.totalSlots}
                        </span>{" "}
                        picked · {g._count.members} member
                        {g._count.members === 1 ? "" : "s"}
                      </div>
                    </div>
                    <span className="text-neutral-400 text-xl leading-none">
                      ›
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </AdminShell>
  );
}
