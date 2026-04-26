import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { updateGroupSchema } from "@/lib/validators";

export async function PATCH(req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const admin = await requireAdminApi();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const group = await prisma.group.findFirst({
    where: { id: params.id, adminId: admin.id },
    include: {
      members: { select: { pickedNumber: true } },
    },
  });
  if (!group) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = updateGroupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const { name, pickingOpen, showMembers } = parsed.data;

  // Compute the authoritative totalSlots for this operation.
  //   - Opening picking: equalise totalSlots to the number of members,
  //     so e.g. 3 members with slots=10 becomes slots=3.
  //   - Never shrink below any already-picked number (safety).
  let nextTotalSlots: number | undefined;
  if (pickingOpen === true) {
    const memberCount = group.members.length;
    if (memberCount < 2) {
      return NextResponse.json(
        { error: "Add at least 2 members before opening picking." },
        { status: 400 }
      );
    }
    const maxPicked = group.members.reduce(
      (m, x) => (x.pickedNumber && x.pickedNumber > m ? x.pickedNumber : m),
      0
    );
    nextTotalSlots = Math.max(memberCount, maxPicked);
  }

  await prisma.group.update({
    where: { id: group.id },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(nextTotalSlots !== undefined ? { totalSlots: nextTotalSlots } : {}),
      ...(pickingOpen !== undefined ? { pickingOpen } : {}),
      ...(showMembers !== undefined ? { showMembers } : {}),
    },
  });

  return NextResponse.json({ ok: true, totalSlots: nextTotalSlots });
}

export async function DELETE(_req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const admin = await requireAdminApi();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const group = await prisma.group.findFirst({
    where: { id: params.id, adminId: admin.id },
    select: { id: true },
  });
  if (!group) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.group.delete({ where: { id: group.id } });
  return NextResponse.json({ ok: true });
}
