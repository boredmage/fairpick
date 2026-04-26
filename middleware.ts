import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Lightweight gate: checks session cookie presence. Full admin identity is
// re-verified in page/route handlers (getCurrentAdmin) against the DB.
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isPublicAdmin =
    pathname.startsWith("/admin/login") ||
    pathname.startsWith("/admin/signup");

  if (!isPublicAdmin && pathname.startsWith("/admin")) {
    const hasSession = req.cookies.get("fairpick_session");
    if (!hasSession) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
