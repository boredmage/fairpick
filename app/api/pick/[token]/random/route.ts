import { NextResponse } from "next/server";
import { prisma, isUniqueViolation, isRecordNotFound } from "@/lib/db";

function shuffle<T>(arr: T[]): T[] {
  // Fisher-Yates; uses Math.random which is sufficient for "feels fair".
  // (Uniqueness is guaranteed by the DB, not the RNG.)
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function POST(_req: Request, props: { params: Promise<{ token: string }> }) {
  const params = await props.params;
  const member = await prisma.member.findUnique({
    where: { inviteToken: params.token },
    include: { group: { select: { id: true, totalSlots: true, pickingOpen: true } } },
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
      {
        error: "You have already picked a number.",
        pickedNumber: member.pickedNumber,
      },
      { status: 409 }
    );
  }

  // Compute available numbers at read-time — two racers may both see the same
  // set but only one will succeed on the atomic update below.
  const taken = await prisma.member.findMany({
    where: {
      groupId: member.group.id,
      pickedNumber: { not: null },
    },
    select: { pickedNumber: true },
  });
  const takenSet = new Set(taken.map((t) => t.pickedNumber));

  const available: number[] = [];
  for (let i = 1; i <= member.group.totalSlots; i++) {
    if (!takenSet.has(i)) available.push(i);
  }

  if (available.length === 0) {
    return NextResponse.json(
      { error: "No numbers left to pick." },
      { status: 409 }
    );
  }

  shuffle(available);

  // Try each candidate atomically. Against concurrent racers, this falls
  // through to the next number on P2002 and retries, until it claims one.
  for (const n of available) {
    try {
      await prisma.member.update({
        where: { id: member.id, pickedNumber: null },
        data: { pickedNumber: n, pickedAt: new Date() },
      });
      return NextResponse.json({ ok: true, pickedNumber: n });
    } catch (e) {
      if (isUniqueViolation(e)) {
        // Another member grabbed this one in the tiny window since our read.
        continue;
      }
      if (isRecordNotFound(e)) {
        // Means this member already picked (via the other endpoint). Refuse.
        return NextResponse.json(
          { error: "You have already picked a number." },
          { status: 409 }
        );
      }
      throw e;
    }
  }

  return NextResponse.json(
    { error: "All numbers were taken before we could claim one. Try again." },
    { status: 409 }
  );
}
