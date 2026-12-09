import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export type ProxyAction =
  | { type: "next" }
  | { type: "redirect"; target: string; status?: 307 | 308 }
  | { type: "rewrite"; target: string };

const BACKOFFICE_AUTH_PATHS = ["/login", "/forgot-password", "/reset-password"];

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * Pure routing decision used by Next.js `proxy.ts` (and tested directly in Vitest):
 * - `/admin*`: enforces `auth-token` cookie; never rewritten to `/vi`
 * - `/login*`, `/forgot-password*`, `/reset-password*`: served directly under `(backoffice)`
 * - `/vi` or `/vi/*`: 308 permanent redirect to canonical same-origin Vietnamese root URL without `/vi`
 * - `/en` or `/en/*`: served directly under `(site)/[locale]` with `locale = "en"`
 * - All other public paths: rewritten internally to `/vi{pathname}` so `(site)/[locale]` renders `locale = "vi"`
 */
export function resolveProxyAction(pathname: string, search: string, hasAuthToken: boolean): ProxyAction {
  if (matchesPrefix(pathname, "/admin")) {
    if (!hasAuthToken) {
      const qs = new URLSearchParams();
      qs.set("returnUrl", pathname);
      return { type: "redirect", target: `/login/?${qs.toString()}`, status: 307 };
    }
    return { type: "next" };
  }

  if (BACKOFFICE_AUTH_PATHS.some((p) => matchesPrefix(pathname, p))) {
    return { type: "next" };
  }

  if (pathname === "/vi" || pathname.startsWith("/vi/")) {
    // Strip all leading slashes/backslashes so `/vi//evil.com` or `/vi/\evil.com` can never become protocol-relative.
    const stripped = pathname.slice(3).replace(/^[/\\]+/, "").replace(/\/+$/, "");
    const normalized = stripped ? `/${stripped}/` : "/";
    return { type: "redirect", target: `${normalized}${search}`, status: 308 };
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
    const qIdx = action.target.indexOf("?");
    const targetPath = qIdx >= 0 ? action.target.slice(0, qIdx) : action.target;
    const targetQuery = qIdx >= 0 ? action.target.slice(qIdx) : "";
    const url = request.nextUrl.clone();
    url.pathname = targetPath.startsWith("/") ? targetPath : `/${targetPath}`;
    url.search = targetQuery;
    return NextResponse.redirect(url, { status: action.status ?? 307 });
  }
  if (action.type === "rewrite") {
    const qIdx = action.target.indexOf("?");
    const targetPath = qIdx >= 0 ? action.target.slice(0, qIdx) : action.target;
    const targetQuery = qIdx >= 0 ? action.target.slice(qIdx) : "";
    const url = request.nextUrl.clone();
    url.pathname = targetPath;
    url.search = targetQuery;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|api/|uploads/|favicon\\.ico|sitemap\\.xml|robots\\.txt|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|map|txt|xml|woff2?|ttf|eot|mp4|webm|pdf|zip)$).*)",
  ],
};
