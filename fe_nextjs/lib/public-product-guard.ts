import { SITE_URL } from "./site-config";

/** Top-level public route segments permanently removed from the public site (now admin-only). */
export const REMOVED_PRODUCT_SEGMENTS = ["san-pham", "danh-muc-san-pham"] as const;

/** Canonical removed route families handed over to i18n (Step 5) and staging verification (Step 7). */
export const REMOVED_PRODUCT_ROUTE_FAMILIES = [
  "/san-pham/",
  "/san-pham/{slug}/",
  "/san-pham/page/{n}/",
  "/danh-muc-san-pham/",
  "/danh-muc-san-pham/{slug}/",
  "/danh-muc-san-pham/{slug}/page/{n}/",
  "/en/san-pham/",
  "/en/san-pham/{slug}/",
  "/en/san-pham/page/{n}/",
  "/en/danh-muc-san-pham/",
  "/en/danh-muc-san-pham/{slug}/",
  "/en/danh-muc-san-pham/{slug}/page/{n}/",
] as const;

const LEGACY_SITE_HOSTS = ["htc-light.vn", "www.htc-light.vn", "t-design.vn", "www.t-design.vn"];
const LOCALE_SEGMENTS = new Set(["vi", "en"]);

function sameSiteHosts(siteUrl: string): Set<string> {
  const hosts = new Set(LEGACY_SITE_HOSTS);
  try {
    const parsed = new URL(siteUrl);
    const host = parsed.hostname.toLowerCase();
    hosts.add(host);
    if (host.startsWith("www.")) hosts.add(host.slice(4));
    else if (host !== "localhost" && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) hosts.add(`www.${host}`);
  } catch {
    // Ignore invalid siteUrl override and keep legacy hosts.
  }
  return hosts;
}

export function isRemovedProductSegment(segment: string): boolean {
  const normalized = segment.trim().toLowerCase();
  return (REMOVED_PRODUCT_SEGMENTS as readonly string[]).includes(normalized);
}

export function isRemovedProductPath(pathname: string): boolean {
  const clean = pathname.split(/[?#]/, 1)[0].replace(/\/+/g, "/");
  const segments = clean.split("/").filter(Boolean).map((s) => {
    try {
      return decodeURIComponent(s).toLowerCase();
    } catch {
      return s.toLowerCase();
    }
  });
  if (segments.length === 0) return false;
  const first = LOCALE_SEGMENTS.has(segments[0]) ? segments[1] : segments[0];
  return first !== undefined && isRemovedProductSegment(first);
}

export function isRemovedProductUrl(rawUrl: string | null | undefined, siteUrl: string = SITE_URL): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith("#")) return false;
  if (/^(?:mailto:|tel:|javascript:|data:)/i.test(trimmed)) return false;

  if (/^(?:https?:)?\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed.startsWith("//") ? `https:${trimmed}` : trimmed);
      if (!sameSiteHosts(siteUrl).has(parsed.hostname.toLowerCase())) return false;
      return isRemovedProductPath(parsed.pathname);
    } catch {
      return false;
    }
  }

  try {
    const resolved = new URL(trimmed, "https://internal.local/");
    return isRemovedProductPath(resolved.pathname);
  } catch {
    return isRemovedProductPath(trimmed);
  }
}

function decodeBasicEntities(value: string): string {
  return value.replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'");
}

function extractHref(attrs: string): string | null {
  const match = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i.exec(attrs);
  if (!match) return null;
  return decodeBasicEntities(match[1] ?? match[2] ?? match[3] ?? "");
}

/**
 * Unwraps `<a href="...">...</a>` pointing to removed public product URLs at render time,
 * preserving inner text, images, formatting, and the original stored data.
 */
export function stripProductLinksFromHtml(html: string, siteUrl: string = SITE_URL): string {
  if (!html) return html;
  return html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (full, attrs: string, inner: string) => {
    const href = extractHref(attrs);
    return href && isRemovedProductUrl(href, siteUrl) ? inner : full;
  });
}
