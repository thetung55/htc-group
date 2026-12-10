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
import { getDictionary, getLocalizedCompany, getLocalizedNav, localizedHref, type Locale } from "@/lib/i18n";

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
  const localizedCompany = getLocalizedCompany(locale);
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
    <header
      className={`sticky top-0 z-40 border-b bg-site-header backdrop-blur-md transition-all duration-300 ${
        scrolled
          ? "border-site-accent/35 shadow-[0_6px_28px_-8px_rgba(0,0,0,0.45)]"
          : "border-site-line/60"
      }`}
    >
      {/* Desktop — Tier 1: Compact utility bar (brand info + language & theme controls) */}
      <div className="hidden border-b border-site-line/60 bg-site-surface/55 lg:block">
        <div className="site-container flex h-9 items-center justify-between gap-6 text-xs">
          <p className="flex min-w-0 items-center gap-2 truncate text-site-muted">
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-site-accent shadow-[0_0_8px_var(--site-accent)]"
              aria-hidden
            />
            <span className="truncate font-medium text-site-text">{localizedCompany.name}</span>
            <span aria-hidden className="text-site-line">·</span>
            <span className="truncate">{d.home.heroBadge}</span>
          </p>
          <div className="flex shrink-0 items-center gap-3">
            <LanguageSwitcher locale={locale} />
            <span aria-hidden className="h-3.5 w-px bg-site-line" />
            <ThemeSwitcher initialTheme={initialTheme} value={theme} onChange={setTheme} locale={locale} compact />
          </div>
        </div>
      </div>

      {/* Desktop — Tier 2: Spacious main navigation row */}
      <div className="site-container hidden items-center justify-between gap-8 py-3.5 lg:flex xl:gap-12">
        <Logo lightLogoUrl={lightLogoUrl} darkLogoUrl={darkLogoUrl} locale={locale} />

        <nav aria-label={d.nav.mainAria} className="flex flex-1 justify-center">
          <ul className="flex items-center justify-center gap-7 xl:gap-10">
            {nav.map((item) => {
              const active = isActive(pathname, item.href, homeHref);
              return (
                <li key={item.href} className="group relative">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex items-center gap-1.5 whitespace-nowrap px-1 py-2.5 text-[15px] font-medium tracking-wide transition-colors hover:text-site-accent-text ${
                      active ? "text-site-accent-text" : "text-site-text"
                    }`}
                  >
                    {item.label}
                    {item.children && <ChevronDown size={14} aria-hidden />}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0.5 h-[2px] origin-left rounded-full bg-site-accent transition-transform duration-200 ${
                        active ? "scale-x-100 shadow-[0_0_10px_var(--site-accent)]" : "scale-x-0 group-hover:scale-x-100"
                      }`}
                    />
                  </Link>
                  {item.children && (
                    <ul className="invisible absolute left-0 top-full min-w-52 rounded-xl border border-site-line bg-site-surface/95 py-2 opacity-0 shadow-2xl backdrop-blur-md transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                      {item.children.map((c) => (
                        <li key={c.href}>
                          <Link
                            href={c.href}
                            className="block px-4 py-2 text-sm text-site-text hover:bg-site-surface2 hover:text-site-accent-text"
                          >
                            {c.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-4 xl:gap-5">
          <SearchForm locale={locale} className="w-44 xl:w-52" />
          <span aria-hidden className="h-6 w-px bg-site-line" />
          <a
            href={`tel:${company.hotline.phone}`}
            className="site-btn site-accent-glow flex shrink-0 items-center gap-2.5 rounded-full bg-site-accent px-4 py-2 text-site-ink hover:bg-site-accent2"
          >
            <Phone size={17} aria-hidden />
            <span className="flex flex-col leading-tight">
              <span className="text-[10px] font-bold tracking-wider">HOTLINE</span>
              <span className="font-mono text-sm font-bold">{company.hotline.phone}</span>
            </span>
          </a>
        </div>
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
              className="flex h-10 w-10 items-center justify-center rounded-full border border-site-line bg-site-surface text-site-text hover:border-site-accent"
            >
              <Search size={18} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-3 border-t border-site-line text-sm">
          <Link href={homeHref} className="border-r border-site-line py-3 text-center text-site-text hover:text-site-accent-text">
            {d.nav.homeMobile}
          </Link>
          <Link href={localizedHref("/ve-chung-toi/", locale)} className="border-r border-site-line py-3 text-center text-site-text hover:text-site-accent-text">
            {d.nav.about}
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="flex items-center justify-center gap-2 py-3 text-site-text hover:text-site-accent-text"
          >
            {d.nav.moreMobile} <Menu size={16} aria-hidden />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label={d.nav.mobileAria}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-site-bg/95 backdrop-blur-md site-fade lg:hidden"
        >
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label={d.nav.closeMenu}
            className="site-btn absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-site-accent text-site-ink"
          >
            <X size={20} />
          </button>
          <nav aria-label={d.nav.mobileAria}>
            <ul className="space-y-5 text-center">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`text-lg font-semibold ${
                      isActive(pathname, item.href, homeHref) ? "text-site-accent-text" : "text-site-text"
                    }`}
                  >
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
        <div
          role="dialog"
          aria-modal="true"
          aria-label={d.search.submitAria}
          className="fixed inset-0 z-50 flex items-start justify-center bg-site-bg/95 px-6 pt-28 backdrop-blur-md site-fade lg:hidden"
        >
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label={d.nav.closeSearch}
            className="site-btn absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-site-accent text-site-ink"
          >
            <X size={20} />
          </button>
          <SearchForm locale={locale} className="w-full max-w-md" autoFocus />
        </div>
      )}
    </header>
  );
}
