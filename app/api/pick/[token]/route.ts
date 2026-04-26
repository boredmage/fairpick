import { NextResponse } from "next/server";
import { prisma, isUniqueViolation, isRecordNotFound } from "@/lib/db";
import { pickSchema } from "@/lib/validators";

export async function GET(_req: Request, props: { params: Promise<{ token: string }> }) {
  const params = await props.params;
  const member = await prisma.member.findUnique({
    where: { inviteToken: params.token },
    include: {
      group: {
        select: { id: true, name: true, totalSlots: true, pickingOpen: true, showMembers: true },
      },
    },
  });
  if (!member) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Other members' picks in this group
  const others = await prisma.member.findMany({
    where: { groupId: member.groupId, NOT: { id: member.id } },
    select: { id: true, name: true, pickedNumber: true },
    orderBy: { name: "asc" },
  });

  const takenNumbers = others
    .map((o) => o.pickedNumber)
    .filter((n): n is number => n !== null);

  const selfHasPicked = member.pickedNumber !== null;

  // Session is "ended" once the admin closes picking — only then do we reveal
  // the other members' names alongside their numbers.
  const sessionEnded = !member.group.pickingOpen;

  // Roster is only returned after this member has picked themselves.
  // While the session is still active, other members appear anonymised.
  const roster = selfHasPicked
    ? [
        {
          id: member.id,
          name: member.name,
          pickedNumber: member.pickedNumber,
          isYou: true,
        },
        ...others.map((o) => ({
          id: o.id,
          name: sessionEnded ? o.name : null, // hidden until session ends
          pickedNumber: o.pickedNumber,
          isYou: false,
        })),
      ]
    : null;

  return NextResponse.json({
    memberId: member.id,
    memberName: member.name,
    pickedNumber: member.pickedNumber,
    pickedAt: member.pickedAt,
    group: {
      id: member.group.id,
      name: member.group.name,
      totalSlots: member.group.totalSlots,
      pickingOpen: member.group.pickingOpen,
      showMembers: member.group.showMembers,
    },
    sessionEnded,
    takenNumbers,
    roster,
  });
}

export async function POST(req: Request, props: { params: Promise<{ token: string }> }) {
  const params = await props.params;
  const body = await req.json().catch(() => null);
  const parsed = pickSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid number." }, { status: 400 });
  }
  const { number } = parsed.data;

  const member = await prisma.member.findUnique({
    where: { inviteToken: params.token },
    include: {
      group: { select: { totalSlots: true, pickingOpen: true } },
    },
  });
  if (!member) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!member.group.pickingOpen) {
    return NextResponse.json(
      { error: "Picking is not open right now." },
      { status: 400 }
    );
  }
  if (member.pickedNumber !== null) {
    return NextResponse.json(
      { error: "You have already picked a number.", pickedNumber: member.pickedNumber },
      { status: 409 }
    );
  }
  if (number < 1 || number > member.group.totalSlots) {
    return NextResponse.json(
      { error: `Pick a number between 1 and ${member.group.totalSlots}.` },
      { status: 400 }
    );
  }

  // Atomic claim:
  //   1. `where.pickedNumber = null` prevents this member from picking twice
  //      (the row will "disappear" to the update if somebody already set it).
  //   2. @@unique([groupId, pickedNumber]) prevents two members claiming the
  //      same number concurrently — one write wins, the other throws P2002.
  try {
    await prisma.member.update({
      where: { id: member.id, pickedNumber: null },
      data: { pickedNumber: number, pickedAt: new Date() },
    });
  } catch (e) {
    if (isUniqueViolation(e)) {
      return NextResponse.json(
        { error: "That number was just taken. Please pick another." },
        { status: 409 }
      );
    }
    if (isRecordNotFound(e)) {
      return NextResponse.json(
        { error: "You have already picked a number." },
        { status: 409 }
      );
    }
    throw e;
  }

  return NextResponse.json({ ok: true, pickedNumber: number });
}
