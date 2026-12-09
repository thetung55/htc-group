import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export type ProxyAction =
  | { type: "next" }
  | { type: "redirect"; target: string }
  | { type: "rewrite"; target: string };

const BACKOFFICE_AUTH_PATHS = ["/login", "/forgot-password", "/reset-password"];

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * Pure routing decision used by Next.js `proxy.ts` (and tested directly in Vitest):
 * - `/admin*`: enforces `auth-token` cookie; never rewritten to `/vi`
 * - `/login*`, `/forgot-password*`, `/reset-password*`: served directly under `(backoffice)`
 * - `/vi` or `/vi/*`: redirects to canonical Vietnamese root URL without `/vi`
 * - `/en` or `/en/*`: served directly under `(site)/[locale]` with `locale = "en"`
 * - All other public paths: rewritten internally to `/vi{pathname}` so `(site)/[locale]` renders `locale = "vi"`
 */
export function resolveProxyAction(pathname: string, search: string, hasAuthToken: boolean): ProxyAction {
  if (matchesPrefix(pathname, "/admin")) {
    if (!hasAuthToken) {
      const qs = new URLSearchParams();
      qs.set("returnUrl", pathname);
      return { type: "redirect", target: `/login/?${qs.toString()}` };
    }
    return { type: "next" };
  }

  if (BACKOFFICE_AUTH_PATHS.some((p) => matchesPrefix(pathname, p))) {
    return { type: "next" };
  }

  if (pathname === "/vi" || pathname.startsWith("/vi/")) {
    const rest = pathname.slice(3) || "/";
    const normalized = rest === "/" ? "/" : rest.endsWith("/") ? rest : `${rest}/`;
    return { type: "redirect", target: `${normalized}${search}` };
  }

  if (pathname === "/en" || pathname.startsWith("/en/")) {
    return { type: "next" };
  }

  const normalized = pathname === "/" ? "/" : pathname.endsWith("/") ? pathname : `${pathname}/`;
  return { type: "rewrite", target: `/vi${normalized}${search}` };
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasToken = Boolean(request.cookies.get("auth-token")?.value);
  const action = resolveProxyAction(pathname, search, hasToken);

  if (action.type === "redirect") {
    return NextResponse.redirect(new URL(action.target, request.url));
  }
  if (action.type === "rewrite") {
    return NextResponse.rewrite(new URL(action.target, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|api/|uploads/|favicon\\.ico|sitemap\\.xml|robots\\.txt|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|map|txt|xml|woff2?|ttf|eot|mp4|webm|pdf|zip)$).*)",
  ],
};
