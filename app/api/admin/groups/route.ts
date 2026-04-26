import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { createGroupSchema } from "@/lib/validators";

export async function POST(req: Request) {
  const admin = await requireAdminApi();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = createGroupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  // totalSlots auto-tracks the number of members, so we start at 1 as a
  // harmless floor — adding members expands it, opening picking equalises it.
  const group = await prisma.group.create({
    data: {
      name: parsed.data.name,
      totalSlots: 1,
      adminId: admin.id,
    },
  });

  return NextResponse.json({ id: group.id });
}
