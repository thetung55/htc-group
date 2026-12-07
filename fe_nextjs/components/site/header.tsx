"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, Menu, Phone, Search, X } from "lucide-react";
import { Logo } from "./logo";
import { SearchForm } from "./search-form";
import { company, mainNav } from "@/lib/site-config";

const trim = (p: string) => (p.length > 1 ? p.replace(/\/$/, "") : p);

function isActive(pathname: string, href: string) {
  const a = trim(pathname);
  const b = trim(href);
  return b === "/" ? a === "/" : a === b || a.startsWith(`${b}/`);
}

/** UI-001 (desktop, sticky) + UI-002 (mobile, overlay menu) + UI-003 (search). */
export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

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
    <header className={`sticky top-0 z-40 bg-black transition-shadow ${scrolled ? "shadow-[0_2px_12px_rgba(0,0,0,.6)]" : ""}`}>
      {/* Desktop */}
      <div className="site-container hidden lg:flex items-center gap-4 xl:gap-6 py-3">
        <Logo />
        <nav aria-label="Menu chính" className="flex-1">
          <ul className="flex items-center justify-center gap-3 xl:gap-5">
            {mainNav.map((item) => (
              <li key={item.href} className="group relative">
                <Link
                  href={item.href}
                  className={`flex items-center gap-1 whitespace-nowrap py-3 text-sm xl:text-[15px] font-medium transition-colors hover:text-site-accent ${
                    isActive(pathname, item.href) ? "text-site-accent" : "text-white"
                  }`}
                >
                  {item.label}
                  {item.children && <ChevronDown size={14} aria-hidden />}
                </Link>
                {item.children && (
                  <ul className="invisible absolute left-0 top-full min-w-52 bg-site-surface py-2 opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                    {item.children.map((c) => (
                      <li key={c.href}>
                        <Link href={c.href} className="block px-4 py-2 text-sm text-white hover:bg-black hover:text-site-accent">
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
        <SearchForm className="w-40 xl:w-48 shrink-0" />
        <a
          href={`tel:${company.hotline.phone}`}
          className="flex shrink-0 items-center gap-2 rounded-full bg-site-accent px-4 py-1.5 text-site-ink hover:bg-site-accent2"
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
        <div className="site-container flex items-center justify-between py-2">
          <Logo />
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Mở ô tìm kiếm"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-300 text-site-ink"
          >
            <Search size={18} />
          </button>
        </div>
        <div className="grid grid-cols-3 border-t border-site-line text-sm">
          <Link href="/" className="border-r border-site-line py-3 text-center text-white">Home</Link>
          <Link href="/ve-chung-toi/" className="border-r border-site-line py-3 text-center text-white">Về chúng tôi</Link>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="flex items-center justify-center gap-2 py-3 text-white"
          >
            Xem thêm <Menu size={16} aria-hidden />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 site-fade lg:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Đóng menu"
            className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-site-accent text-site-ink"
          >
            <X size={20} />
          </button>
          <nav aria-label="Menu di động">
            <ul className="space-y-5 text-center">
              {mainNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={`text-lg ${isActive(pathname, item.href) ? "text-site-accent" : "text-white"}`}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}

      {searchOpen && (
        <div role="dialog" aria-modal="true" aria-label="Tìm kiếm" className="fixed inset-0 z-50 flex items-start justify-center bg-black/95 px-6 pt-28 site-fade lg:hidden">
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Đóng tìm kiếm"
            className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-site-accent text-site-ink"
          >
            <X size={20} />
          </button>
          <SearchForm className="w-full max-w-md" autoFocus />
        </div>
      )}
    </header>
  );
}
