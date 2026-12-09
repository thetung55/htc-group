import { notFound } from "next/navigation";

/** Keeps unmatched multi-segment public routes inside `(site)/[locale]/layout.tsx` (preserving locale, theme, header/footer). */
export default function UnmatchedSiteRoute() {
  notFound();
}
