import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";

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
