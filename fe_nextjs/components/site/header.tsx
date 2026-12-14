"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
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
  initialTheme = "dark",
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
  const [headerHidden, setHeaderHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuOrigin, setMenuOrigin] = useState<{ x: string; y: string }>({ x: "86%", y: "88px" });
  const [searchOpen, setSearchOpen] = useState(false);
  const [hoveredChildIdx, setHoveredChildIdx] = useState<number | null>(null);
  const lastScrollY = useRef(0);
  const headerRef = useRef<HTMLElement>(null);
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

  // #212 Hide-on-scroll smart slim frosted header
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || 0;
      const delta = y - lastScrollY.current;
      setScrolled(y > 14);

      if (menuOpen || searchOpen || y < 80) {
        setHeaderHidden(false);
      } else if (delta > 8 && y > 240 && !headerRef.current?.matches(":focus-within")) {
        setHeaderHidden(true);
      } else if (delta < -4) {
        setHeaderHidden(false);
      }
      lastScrollY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [menuOpen, searchOpen]);

  // Close overlays after navigating.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpen(false);
    setSearchOpen(false);
  }

  useEffect(() => {
    if (!menuOpen && !searchOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen, searchOpen]);

  const openMobileMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMenuOrigin({
      x: `${(rect.left + rect.width / 2).toFixed(0)}px`,
      y: `${(rect.top + rect.height / 2).toFixed(0)}px`,
    });
    setMenuOpen(true);
  };

  return (
    <>
      <header
        ref={headerRef}
        onFocus={() => setHeaderHidden(false)}
        className={`sticky top-0 z-40 border-b bg-site-header backdrop-blur-lg transition-all duration-300 ${
          headerHidden ? "-translate-y-full" : "translate-y-0"
        } ${
          scrolled
            ? "border-site-accent/35 shadow-[0_10px_34px_-12px_rgba(0,0,0,0.52)]"
            : "border-site-line/60"
        }`}
      >
      {/* Desktop — Tier 1: Compact utility bar (smoothly collapses on scroll #212) */}
      <div
        className={`hidden border-site-line/60 bg-site-surface/55 transition-all duration-300 lg:block ${
          scrolled ? "max-h-0 overflow-hidden border-b-0 opacity-0" : "max-h-12 border-b opacity-100"
        }`}
      >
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

      {/* Desktop — Tier 2: Spacious main navigation row (slims smoothly when scrolled) */}
      <div
        className={`site-container hidden items-center justify-between gap-5 transition-[padding] duration-300 lg:flex xl:gap-10 ${
          scrolled ? "py-2.5" : "py-3.5"
        }`}
      >
        <Logo lightLogoUrl={lightLogoUrl} darkLogoUrl={darkLogoUrl} locale={locale} />

        <nav aria-label={d.nav.mainAria} className="flex flex-1 justify-center">
          <ul className="flex items-center justify-center gap-5 xl:gap-9">
            {nav.map((item) => {
              const active = isActive(pathname, item.href, homeHref);
              return (
                <li
                  key={item.href}
                  className="group relative"
                  onMouseLeave={() => setHoveredChildIdx(null)}
                >
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex items-center gap-1.5 whitespace-nowrap px-1 py-2.5 text-[15px] font-medium tracking-wide transition-colors hover:text-site-accent-text ${
                      active ? "text-site-accent-text" : "text-site-text"
                    }`}
                  >
                    {item.label}
                    {item.children && (
                      <ChevronDown
                        size={14}
                        aria-hidden
                        className="transition-transform duration-300 group-hover:rotate-180 group-focus-within:rotate-180"
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0.5 h-[2px] origin-left rounded-full bg-gradient-to-r from-site-accent to-site-warm transition-transform duration-300 ${
                        active ? "scale-x-100 shadow-[0_0_10px_var(--site-accent)]" : "scale-x-0 group-hover:scale-x-100"
                      }`}
                    />
                  </Link>
                  {item.children && (
                    <ul className="site-dropdown-panel invisible absolute left-0 top-full mt-1 min-w-56 rounded-xl border border-site-accent/25 bg-site-surface/95 p-1.5 opacity-0 shadow-[0_22px_48px_-18px_rgba(0,0,0,0.65)] backdrop-blur-xl group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                      {item.children.map((c, cIdx) => (
                        <li
                          key={c.href}
                          onMouseEnter={() => setHoveredChildIdx(cIdx)}
                          className="relative"
                        >
                          <Link
                            href={c.href}
                            className={`relative z-10 flex items-center justify-between rounded-lg px-3.5 py-2 text-sm transition-colors duration-200 ${
                              hoveredChildIdx === cIdx
                                ? "bg-site-accent/14 text-site-accent-text"
                                : "text-site-text hover:bg-site-surface2 hover:text-site-accent-text"
                            }`}
                          >
                            <span>{c.label}</span>
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 rounded-full bg-site-accent transition-all duration-200 ${
                                hoveredChildIdx === cIdx ? "scale-100 opacity-100" : "scale-0 opacity-0"
                              }`}
                            />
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

        <div className="flex shrink-0 items-center gap-3 xl:gap-4">
          <SearchForm locale={locale} className="w-36 xl:w-48" />
          <span aria-hidden className="h-6 w-px bg-site-line" />
          <a
            href={`tel:${company.hotline.phone}`}
            className="site-btn site-cta-orbit site-sheen site-accent-glow flex shrink-0 items-center gap-2 rounded-full bg-site-accent px-3.5 py-2 text-site-ink hover:bg-site-accent2 xl:gap-2.5 xl:px-4"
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
          <div className="flex shrink-0 items-center gap-1.5">
            <LanguageSwitcher locale={locale} />
            <ThemeSwitcher initialTheme={initialTheme} value={theme} onChange={setTheme} locale={locale} compact />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={d.nav.openSearch}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-site-line bg-site-surface text-site-text transition-colors hover:border-site-accent sm:h-10 sm:w-10"
            >
              <Search size={17} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-3 border-t border-site-line text-[13px] font-medium sm:text-sm">
          <Link
            href={homeHref}
            className={`whitespace-nowrap border-r border-site-line px-2 py-3 text-center transition-colors hover:text-site-accent-text ${
              isActive(pathname, homeHref, homeHref) ? "text-site-accent-text" : "text-site-text"
            }`}
          >
            {d.nav.homeMobile}
          </Link>
          <Link
            href={localizedHref("/ve-chung-toi/", locale)}
            className={`whitespace-nowrap border-r border-site-line px-2 py-3 text-center transition-colors hover:text-site-accent-text ${
              isActive(pathname, localizedHref("/ve-chung-toi/", locale), homeHref) ? "text-site-accent-text" : "text-site-text"
            }`}
          >
            {d.nav.about}
          </Link>
          <button
            type="button"
            onClick={openMobileMenu}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="flex items-center justify-center gap-1.5 whitespace-nowrap px-2 py-3 text-site-text transition-colors hover:text-site-accent-text"
          >
            {d.nav.moreMobile} <Menu size={16} aria-hidden />
          </button>
        </div>
      </div>
      </header>

      {/* Rendered outside <header> so backdrop-blur / translate-y never trap position:fixed */}
      {menuOpen && (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label={d.nav.mobileAria}
          style={
            {
              "--menu-ox": menuOrigin.x,
              "--menu-oy": menuOrigin.y,
            } as CSSProperties
          }
          className="site-mobile-menu-reveal fixed inset-0 z-50 flex h-dvh w-screen flex-col items-center justify-center overflow-y-auto bg-site-bg/98 px-6 py-20 backdrop-blur-xl lg:hidden"
        >
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label={d.nav.closeMenu}
            className="site-btn site-accent-glow fixed right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-site-accent text-site-ink sm:right-5 sm:top-5"
          >
            <X size={20} />
          </button>
          <nav aria-label={d.nav.mobileAria} className="w-full max-w-sm">
            <ul className="space-y-4 text-center sm:space-y-5">
              {nav.map((item, i) => (
                <li
                  key={item.href}
                  className="site-mobile-stagger"
                  style={{ animationDelay: `${60 + i * 45}ms` }}
                >
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`inline-block py-1 text-xl font-semibold tracking-tight transition-colors sm:text-2xl ${
                      isActive(pathname, item.href, homeHref) ? "text-site-accent-text" : "text-site-text hover:text-site-accent-text"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div
            className="site-mobile-stagger mt-8 flex flex-col items-center gap-4 border-t border-site-line/80 pt-6"
            style={{ animationDelay: `${80 + nav.length * 45}ms` }}
          >
            <div className="flex flex-wrap items-center justify-center gap-3">
              <LanguageSwitcher locale={locale} />
              <ThemeSwitcher initialTheme={initialTheme} value={theme} onChange={setTheme} locale={locale} />
            </div>
            <a
              href={`tel:${company.hotline.phone}`}
              className="site-btn site-accent-glow mt-1 inline-flex items-center gap-2 rounded-full bg-site-accent px-5 py-2.5 text-sm font-bold text-site-ink hover:bg-site-accent2"
            >
              <Phone size={16} aria-hidden />
              <span className="font-mono">{company.hotline.phone}</span>
            </a>
          </div>
        </div>
      )}

      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={d.search.submitAria}
          className="fixed inset-0 z-50 flex h-dvh w-screen items-start justify-center overflow-y-auto bg-site-bg/98 px-5 pt-24 backdrop-blur-xl site-fade lg:hidden"
        >
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label={d.nav.closeSearch}
            className="site-btn fixed right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-site-accent text-site-ink sm:right-5 sm:top-5"
          >
            <X size={20} />
          </button>
          <SearchForm locale={locale} className="w-full max-w-md" autoFocus />
        </div>
      )}
    </>
  );
}
