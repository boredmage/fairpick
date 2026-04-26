import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma, isUniqueViolation } from "@/lib/db";
import { getSession } from "@/lib/session";
import { signupSchema } from "@/lib/validators";

export async function POST(req: Request) {
  if (process.env.ALLOW_SIGNUP !== "true") {
    return NextResponse.json(
      { error: "Signup is disabled." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const { email, password } = parsed.data;

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const admin = await prisma.admin.create({
      data: { email, passwordHash },
      select: { id: true, email: true },
    });
    const session = await getSession();
    session.adminId = admin.id;
    session.email = admin.email;
    await session.save();
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (isUniqueViolation(e)) {
      return NextResponse.json(
        { error: "An account with that email already exists." },
        { status: 409 }
      );
    }
    throw e;
  }
}
