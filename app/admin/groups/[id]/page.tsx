import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminShell } from "@/components/AdminShell";
import { GroupClient } from "./GroupClient";

export const dynamic = "force-dynamic";

export default async function GroupPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const params = await props.params;
  const admin = await requireAdminPage();

  const group = await prisma.group.findFirst({
    where: { id: params.id, adminId: admin.id },
    include: {
      members: {
        orderBy: [{ pickedNumber: "asc" }, { createdAt: "asc" }],
      },
    },
  });

  if (!group) notFound();

  return (
    <AdminShell email={admin.email}>
      <Link href="/admin/dashboard" className="text-sm text-brand hover:underline inline-flex items-center gap-1.5">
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
        <span>All groups</span>
      </Link>
      <GroupClient
        group={{
          id: group.id,
          name: group.name,
          totalSlots: group.totalSlots,
          pickingOpen: group.pickingOpen,
          showMembers: group.showMembers,
        }}
        members={group.members.map((m) => ({
          id: m.id,
          name: m.name,
          inviteToken: m.inviteToken,
          pickedNumber: m.pickedNumber,
          pickedAt: m.pickedAt?.toISOString() ?? null,
        }))}
      />
    </AdminShell>
  );
}
