import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { addMemberSchema } from "@/lib/validators";

export async function POST(req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const admin = await requireAdminApi();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const group = await prisma.group.findFirst({
    where: { id: params.id, adminId: admin.id },
    select: { id: true, totalSlots: true },
  });
  if (!group) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = addMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  // Create member + auto-expand slots atomically. After creation, the total
  // slots must equal at least the member count.
  const result = await prisma.$transaction(async (tx) => {
    const member = await tx.member.create({
      data: {
        groupId: group.id,
        name: parsed.data.name,
        inviteToken: nanoid(24),
      },
      select: { id: true, name: true, inviteToken: true },
    });
    const count = await tx.member.count({ where: { groupId: group.id } });
    if (count > group.totalSlots) {
      await tx.group.update({
        where: { id: group.id },
        data: { totalSlots: count },
      });
    }
    return { member, newTotalSlots: Math.max(group.totalSlots, count) };
  });

  return NextResponse.json({
    ...result.member,
    totalSlots: result.newTotalSlots,
  });
}
