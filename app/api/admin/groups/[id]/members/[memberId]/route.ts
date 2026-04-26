import { NextResponse } from "next/server";
import { prisma, isUniqueViolation, isRecordNotFound } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { pickSchema } from "@/lib/validators";

export async function PATCH(
  req: Request,
  props: { params: Promise<{ id: string; memberId: string }> }
) {
  const params = await props.params;
  const admin = await requireAdminApi();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = pickSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid number." }, { status: 400 });
  }
  const { number } = parsed.data;

  const member = await prisma.member.findFirst({
    where: {
      id: params.memberId,
      groupId: params.id,
      group: { adminId: admin.id },
    },
    include: { group: { select: { totalSlots: true, pickingOpen: true } } },
  });

  if (!member) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!member.group.pickingOpen) {
    return NextResponse.json(
      { error: "Start the session before assigning numbers." },
      { status: 400 }
    );
  }
  
  if (member.pickedNumber !== null) {
    return NextResponse.json(
      { error: "Member already has a number.", pickedNumber: member.pickedNumber },
      { status: 409 }
    );
  }

  if (number < 1 || number > member.group.totalSlots) {
    return NextResponse.json(
      { error: `Pick a number between 1 and ${member.group.totalSlots}.` },
      { status: 400 }
    );
  }

  try {
    await prisma.member.update({
      where: { id: member.id, pickedNumber: null },
      data: { pickedNumber: number, pickedAt: new Date() },
    });
  } catch (e) {
    if (isUniqueViolation(e)) {
      return NextResponse.json(
        { error: "That number is already taken." },
        { status: 409 }
      );
    }
    if (isRecordNotFound(e)) {
      return NextResponse.json(
        { error: "Member already has a number." },
        { status: 409 }
      );
    }
    throw e;
  }

  return NextResponse.json({ ok: true, pickedNumber: number });
}

export async function DELETE(
  _req: Request,
  props: { params: Promise<{ id: string; memberId: string }> }
) {
  const params = await props.params;
  const admin = await requireAdminApi();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const member = await prisma.member.findFirst({
    where: {
      id: params.memberId,
      groupId: params.id,
      group: { adminId: admin.id },
    },
    select: { id: true, pickedNumber: true },
  });
  if (!member) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (member.pickedNumber !== null) {
    return NextResponse.json(
      {
        error:
          "This member has already picked a number. Reset the picks first if you really want to remove them.",
      },
      { status: 400 }
    );
  }

  await prisma.member.delete({ where: { id: member.id } });
  return NextResponse.json({ ok: true });
}
