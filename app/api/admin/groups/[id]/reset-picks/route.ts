import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";

export async function POST(_req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const admin = await requireAdminApi();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const group = await prisma.group.findFirst({
    where: { id: params.id, adminId: admin.id },
    select: { id: true },
  });
  if (!group) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.member.updateMany({
    where: { groupId: group.id },
    data: { pickedNumber: null, pickedAt: null },
  });

  // Also close picking so a second round is a deliberate action
  await prisma.group.update({
    where: { id: group.id },
    data: { pickingOpen: false },
  });

  return NextResponse.json({ ok: true });
}
