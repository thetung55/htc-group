import { notFound, permanentRedirect } from "next/navigation";

/**
 * Parses the {n} of a ".../page/{n}/" URL. Page 1 redirects to the base URL (as WordPress does);
 * anything that is not a whole number ≥ 2 is a 404.
 */
export function parsePageParam(raw: string, baseUrl: string): number {
  if (!/^\d{1,6}$/.test(raw)) notFound();
  const n = Number(raw);
  if (n === 1) permanentRedirect(baseUrl);
  if (n < 1) notFound();
  return n;
}

/** Slugs accepted by the API: lowercase a–z, 0–9 and single dashes. Anything else is a 404 without an API call. */
export function assertSlug(slug: string): string {
  let s: string;
  try {
    s = decodeURIComponent(slug);
  } catch {
    notFound();
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) || s.length > 200) notFound();
  return s;
}
