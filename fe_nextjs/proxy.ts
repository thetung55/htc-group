import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Only the admin area needs a login; the public site is open to everyone.
export function proxy(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value;

  if (!token) {
    const loginUrl = new URL("/login/", request.url);
    loginUrl.searchParams.set("returnUrl", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Do NOT redirect authenticated users away from /login here.
  // Cookie and Zustand store can be out of sync (cookie exists but store cleared).
  // The client handles "already authenticated → go to the admin" to avoid redirect loops.
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
