"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, Menu, Phone, Search, X } from "lucide-react";
import { Logo } from "./logo";
import { SearchForm } from "./search-form";
import { ThemeSwitcher } from "./theme-switcher";
import { LanguageSwitcher } from "./language-switcher";
import { company } from "@/lib/site-config";
import type { ThemeMode } from "@/lib/site-theme";
import { getDictionary, getLocalizedNav, localizedHref, type Locale } from "@/lib/i18n";

const trim = (p: string) => (p.length > 1 ? p.replace(/\/$/, "") : p);

function isActive(pathname: string, href: string, homeHref: string) {
  const a = trim(pathname);
  const b = trim(href);
  const h = trim(homeHref);
  return b === h ? a === h : a === b || a.startsWith(`${b}/`);
}

/** UI-001 (desktop, sticky) + UI-002 (mobile, overlay menu) + UI-003 (search) + ThemeSwitcher + LanguageSwitcher. */
export function Header({
  initialTheme = "system",
  lightLogoUrl,
  darkLogoUrl,
  locale = "vi",
}: {
  initialTheme?: ThemeMode;
  lightLogoUrl?: string | null;
  darkLogoUrl?: string | null;
  locale?: Locale;
}) {
  const pathname = usePathname() || "/";
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(initialTheme);
  const [lastInitialTheme, setLastInitialTheme] = useState<ThemeMode>(initialTheme);
  if (initialTheme !== lastInitialTheme) {
    setLastInitialTheme(initialTheme);
    setTheme(initialTheme);
  }

  const d = getDictionary(locale);
  const nav = getLocalizedNav(locale);
  const homeHref = localizedHref("/", locale);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close overlays after navigating.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpen(false);
    setSearchOpen(false);
  }

  useEffect(() => {
    if (!menuOpen && !searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, searchOpen]);

  return (
    <header className={`sticky top-0 z-40 border-b border-site-line/60 bg-site-header transition-shadow ${scrolled ? "shadow-[0_2px_12px_rgba(0,0,0,.25)]" : ""}`}>
      {/* Desktop */}
      <div className="site-container hidden lg:flex items-center gap-3 xl:gap-4 py-3">
        <Logo lightLogoUrl={lightLogoUrl} darkLogoUrl={darkLogoUrl} locale={locale} />
        <nav aria-label={d.nav.mainAria} className="flex-1">
          <ul className="flex items-center justify-center gap-2.5 xl:gap-4">
            {nav.map((item) => (
              <li key={item.href} className="group relative">
                <Link
                  href={item.href}
                  className={`flex items-center gap-1 whitespace-nowrap py-3 text-sm xl:text-[15px] font-medium transition-colors hover:text-site-accent ${
                    isActive(pathname, item.href, homeHref) ? "text-site-accent" : "text-site-text"
                  }`}
                >
                  {item.label}
                  {item.children && <ChevronDown size={14} aria-hidden />}
                </Link>
                {item.children && (
                  <ul className="invisible absolute left-0 top-full min-w-52 border border-site-line bg-site-surface py-2 opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                    {item.children.map((c) => (
                      <li key={c.href}>
                        <Link href={c.href} className="block px-4 py-2 text-sm text-site-text hover:bg-site-bg hover:text-site-accent">
                          {c.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <SearchForm locale={locale} className="w-32 xl:w-40 shrink-0" />
        <LanguageSwitcher locale={locale} />
        <ThemeSwitcher initialTheme={initialTheme} value={theme} onChange={setTheme} locale={locale} compact />
        <a
          href={`tel:${company.hotline.phone}`}
          className="flex shrink-0 items-center gap-2 rounded-full bg-site-accent px-3.5 py-1.5 text-site-ink hover:bg-site-accent2"
        >
          <Phone size={18} aria-hidden />
          <span className="flex flex-col leading-tight">
            <span className="text-[11px] font-bold">HOTLINE</span>
            <span className="text-sm font-bold">{company.hotline.phone}</span>
          </span>
        </a>
      </div>

      {/* Mobile */}
      <div className="lg:hidden">
        <div className="site-container flex items-center justify-between gap-2 py-2">
          <Logo lightLogoUrl={lightLogoUrl} darkLogoUrl={darkLogoUrl} locale={locale} />
          <div className="flex items-center gap-1.5">
            <LanguageSwitcher locale={locale} />
            <ThemeSwitcher initialTheme={initialTheme} value={theme} onChange={setTheme} locale={locale} compact />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={d.nav.openSearch}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-site-line bg-site-surface text-site-text"
            >
              <Search size={18} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-3 border-t border-site-line text-sm">
          <Link href={homeHref} className="border-r border-site-line py-3 text-center text-site-text">{d.nav.homeMobile}</Link>
          <Link href={localizedHref("/ve-chung-toi/", locale)} className="border-r border-site-line py-3 text-center text-site-text">{d.nav.about}</Link>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="flex items-center justify-center gap-2 py-3 text-site-text"
          >
            {d.nav.moreMobile} <Menu size={16} aria-hidden />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label={d.nav.mobileAria} className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-site-bg/95 site-fade lg:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label={d.nav.closeMenu}
            className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-site-accent text-site-ink"
          >
            <X size={20} />
          </button>
          <nav aria-label={d.nav.mobileAria}>
            <ul className="space-y-5 text-center">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={`text-lg ${isActive(pathname, item.href, homeHref) ? "text-site-accent" : "text-site-text"}`}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-8 flex flex-col items-center gap-4">
            <LanguageSwitcher locale={locale} />
            <ThemeSwitcher initialTheme={initialTheme} value={theme} onChange={setTheme} locale={locale} />
          </div>
        </div>
      )}

      {searchOpen && (
        <div role="dialog" aria-modal="true" aria-label={d.search.submitAria} className="fixed inset-0 z-50 flex items-start justify-center bg-site-bg/95 px-6 pt-28 site-fade lg:hidden">
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label={d.nav.closeSearch}
            className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-site-accent text-site-ink"
          >
            <X size={20} />
          </button>
          <SearchForm locale={locale} className="w-full max-w-md" autoFocus />
        </div>
      )}
    </header>
  );
}
