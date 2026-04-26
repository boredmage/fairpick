import { redirect } from "next/navigation";
import { getSession } from "./session";
import { prisma } from "./db";

export async function getCurrentAdmin() {
  const session = await getSession();
  if (!session.adminId) return null;
  const admin = await prisma.admin.findUnique({
    where: { id: session.adminId },
    select: { id: true, email: true },
  });
  return admin;
}

/**
 * For server components / server actions: redirect to /admin/login if not signed in.
 */
export async function requireAdminPage() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/**
 * For API routes: returns admin or null. Caller returns 401 when null.
 */
export async function requireAdminApi() {
  return getCurrentAdmin();
}
