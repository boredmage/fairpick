import type { SessionOptions } from "iron-session";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";

export type SessionData = {
  adminId?: string;
  email?: string;
};

const password = process.env.IRON_SESSION_PASSWORD;
if (!password || password.length < 32) {
  // Throwing at import time surfaces misconfiguration immediately on first request.
  throw new Error(
    "IRON_SESSION_PASSWORD must be set and at least 32 characters. See .env.example."
  );
}

export const sessionOptions: SessionOptions = {
  password,
  cookieName: "fairpick_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  },
};

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions);
}
