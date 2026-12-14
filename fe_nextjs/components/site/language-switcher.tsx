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
    `relative z-10 inline-flex items-center justify-center rounded-full px-2.5 py-1 text-xs font-semibold transition-colors duration-200 ${
      active
        ? "text-site-ink"
        : "text-site-muted hover:text-site-text"
    }`;

  return (
    <div
      role="group"
      aria-label={d.lang.groupAria}
      className={`relative inline-grid grid-cols-2 items-center rounded-full border border-site-line bg-site-surface p-0.5 ${className}`}
    >
      {/* Spring sliding language capsule */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0.5 left-0.5 z-0 w-[calc(50%-2px)] rounded-full bg-site-accent shadow-[0_0_12px_-3px_rgb(var(--site-accent-rgb)/0.65)] transition-transform duration-300"
        style={{
          transform: locale === "en" ? "translate3d(100%, 0, 0)" : "translate3d(0, 0, 0)",
          transitionTimingFunction: "var(--site-spring, cubic-bezier(0.34, 1.45, 0.64, 1))",
        }}
      />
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
