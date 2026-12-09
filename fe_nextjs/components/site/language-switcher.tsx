"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { getDictionary, switchLocaleHref, type Locale } from "@/lib/i18n";

function SwitcherLinks({ locale, className }: { locale: Locale; className: string }) {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ?? "";
  const d = getDictionary(locale);

  const viHref = switchLocaleHref(pathname, search, "vi");
  const enHref = switchLocaleHref(pathname, search, "en");

  const pill = (active: boolean) =>
    `inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold transition-colors ${
      active
        ? "bg-site-accent text-site-ink"
        : "text-site-muted hover:text-site-text"
    }`;

  return (
    <div
      role="group"
      aria-label={d.lang.groupAria}
      className={`inline-flex items-center rounded-full border border-site-line bg-site-surface p-0.5 ${className}`}
    >
      <Link href={viHref} aria-label={d.lang.viLabel} aria-current={locale === "vi" ? "true" : undefined} className={pill(locale === "vi")}>
        VI
      </Link>
      <Link href={enHref} aria-label={d.lang.enLabel} aria-current={locale === "en" ? "true" : undefined} className={pill(locale === "en")}>
        EN
      </Link>
    </div>
  );
}

/** Bilingual switcher (VI / EN) preserving current route and active query parameters. */
export function LanguageSwitcher({
  locale = "vi",
  className = "",
}: {
  locale?: Locale;
  className?: string;
}) {
  const d = getDictionary(locale);
  const pill = (active: boolean) =>
    `inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ${
      active ? "bg-site-accent text-site-ink" : "text-site-muted"
    }`;

  return (
    <Suspense
      fallback={
        <div
          role="group"
          aria-label={d.lang.groupAria}
          className={`inline-flex items-center rounded-full border border-site-line bg-site-surface p-0.5 ${className}`}
        >
          <Link href="/" className={pill(locale === "vi")}>VI</Link>
          <Link href="/en/" className={pill(locale === "en")}>EN</Link>
        </div>
      }
    >
      <SwitcherLinks locale={locale} className={className} />
    </Suspense>
  );
}
