"use client";

import { useParams, usePathname } from "next/navigation";
import { NotFoundContent } from "./not-found-content";
import type { Locale } from "@/lib/i18n";

/** Client wrapper for `[locale]/not-found.tsx` so `/en/*` 404s render English copy & links. */
export function LocalizedNotFound() {
  const params = useParams<{ locale?: string }>();
  const pathname = usePathname() || "";
  const locale: Locale =
    params?.locale === "en" || pathname === "/en" || pathname.startsWith("/en/")
      ? "en"
      : "vi";
  return <NotFoundContent locale={locale} />;
}
