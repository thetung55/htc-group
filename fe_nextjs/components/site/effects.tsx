"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { useBarLightsEnabled } from "@/lib/bar-lighting";
import { isSafeHttpUrl } from "@/lib/site-theme";
import type { Partner } from "@/types/content";
import type { Locale } from "@/lib/i18n";

/**
 * #228 Cursor-lit Glowing Card Borders + #050 Soft Specular Glare.
 * Tracks pointer position on desktop fine pointers and updates CSS variables (--cx, --cy, --card-o)
 * on nearby `.site-card` elements so an overhead bar spotlight bleeds naturally across card gaps.
 */
export function CardSpotlightController() {
  const [lightsOn] = useBarLightsEnabled();

  useEffect(() => {
    if (!lightsOn || typeof window === "undefined") return;
    const finePointer = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reduceMotion) return;

    const root = document.querySelector<HTMLElement>(".site-theme");
    if (!root) return;

    const RADIUS = 380;
    const activeCards = new Set<HTMLElement>();
    let pointerX = -9999;
    let pointerY = -9999;
    let inside = false;
    let rafId = 0;

    const clearAll = () => {
      activeCards.forEach((card) => {
        card.style.setProperty("--card-o", "0");
      });
      activeCards.clear();
    };

    const flush = () => {
      rafId = 0;
      if (!inside) {
        clearAll();
        return;
      }

      const cards = root.querySelectorAll<HTMLElement>(".site-card");
      const nextActive = new Set<HTMLElement>();

      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        const rect = card.getBoundingClientRect();
        // Quick viewport + proximity reject
        if (
          rect.bottom < -RADIUS ||
          rect.top > window.innerHeight + RADIUS ||
          pointerX < rect.left - RADIUS ||
          pointerX > rect.right + RADIUS ||
          pointerY < rect.top - RADIUS ||
          pointerY > rect.bottom + RADIUS
        ) {
          continue;
        }

        const lx = pointerX - rect.left;
        const ly = pointerY - rect.top;
        // Distance to nearest point on card rect for smooth edge falloff
        const dx = Math.max(rect.left - pointerX, 0, pointerX - rect.right);
        const dy = Math.max(rect.top - pointerY, 0, pointerY - rect.bottom);
        const dist = Math.hypot(dx, dy);
        const intensity = Math.max(0, Math.min(1, 1 - dist / RADIUS));

        if (intensity > 0.01) {
          card.style.setProperty("--cx", `${lx.toFixed(1)}px`);
          card.style.setProperty("--cy", `${ly.toFixed(1)}px`);
          card.style.setProperty("--card-o", intensity.toFixed(3));
          nextActive.add(card);
        }
      }

      activeCards.forEach((card) => {
        if (!nextActive.has(card)) {
          card.style.setProperty("--card-o", "0");
        }
      });
      activeCards.clear();
      nextActive.forEach((c) => activeCards.add(c));
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(flush);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointerX = e.clientX;
      pointerY = e.clientY;
      inside = true;
      schedule();
    };

    const onLeave = () => {
      inside = false;
      schedule();
    };

    const onScroll = () => {
      if (inside) schedule();
    };

    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
      clearAll();
    };
  }, [lightsOn]);

  return null;
}

/**
 * #002 Magnetic Arrow CTA + #001 Liquid Glass Specular Highlight + #211/#452 Orbiting Conic Border.
 * Works seamlessly from Server Components via `ButtonLink`.
 */
export function InteractiveButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
  orbit = true,
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "light";
  className?: string;
  orbit?: boolean;
}) {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse") return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const el = linkRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / (rect.width || 1) - 0.5;
    const ny = (e.clientY - rect.top) / (rect.height || 1) - 0.5;

    el.style.setProperty("--mx", `${(((e.clientX - rect.left) / (rect.width || 1)) * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(((e.clientY - rect.top) / (rect.height || 1)) * 100).toFixed(1)}%`);
    el.style.transform = `translate3d(${(nx * 6).toFixed(2)}px, ${(ny * 4 - 1.5).toFixed(2)}px, 0)`;
    if (innerRef.current) {
      innerRef.current.style.transform = `translate3d(${(nx * 3.2).toFixed(2)}px, ${(ny * 2).toFixed(2)}px, 0)`;
    }
  };

  const handlePointerLeave = () => {
    if (linkRef.current) linkRef.current.style.transform = "";
    if (innerRef.current) innerRef.current.style.transform = "";
  };

  const style =
    variant === "primary"
      ? `${orbit ? "site-cta-orbit " : ""}site-sheen bg-site-accent text-site-ink shadow-[0_0_24px_-6px_rgb(var(--site-accent-rgb)/0.65)] hover:bg-site-accent2 hover:shadow-[0_0_32px_-4px_rgb(var(--site-accent-rgb)/0.82)]`
      : "site-glass-btn border border-site-accent/55 bg-site-bg/75 text-site-accent-text backdrop-blur-sm hover:border-site-accent hover:bg-site-accent hover:text-site-ink";

  return (
    <Link
      ref={linkRef}
      href={href}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`site-btn group/cta inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-center text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-accent ${style} ${className}`}
    >
      <span
        ref={innerRef}
        className="inline-flex items-center justify-center gap-1.5 transition-transform duration-300 ease-out"
      >
        {children}
      </span>
    </Link>
  );
}

/**
 * #450 Scroll-Progress Ring Back-to-Top button.
 * Renders a compact circular button with an SVG arc filling smoothly with reading progress.
 */
export function BackToTopRing({ locale = "vi" }: { locale?: Locale }) {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let raf = 0;

    const update = () => {
      raf = 0;
      const y = window.scrollY || 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setVisible(y > 320);
      setProgress(Math.max(0, Math.min(1, y / max)));
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    raf = window.requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  const r = 18;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - progress);
  const label = locale === "en" ? "Back to top" : "Lên đầu trang";

  const scrollTop = () => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <button
      type="button"
      onClick={scrollTop}
      aria-label={label}
      title={label}
      className={`back-to-top-btn site-btn group relative flex h-9 w-9 items-center justify-center rounded-full border border-site-accent/45 bg-site-surface/90 text-site-accent-text shadow-[0_10px_28px_-10px_rgba(0,0,0,0.65)] backdrop-blur-md transition-all duration-300 hover:border-site-accent hover:bg-site-accent hover:text-site-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-accent sm:h-11 sm:w-11 md:h-12 md:w-12 ${
        visible
          ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
          : "pointer-events-none translate-y-3 scale-90 opacity-0"
      }`}
    >
      <svg
        viewBox="0 0 44 44"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
      >
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="opacity-20"
        />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-150 ease-out"
        />
      </svg>
      <ArrowUp
        size={17}
        aria-hidden="true"
        className="relative z-10 transition-transform duration-300 group-hover:-translate-y-0.5"
      />
    </button>
  );
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/**
 * #426 Odometer Rolling Digits.
 * Rolls each numeric digit vertically inside its own clipped reel once scrolled into view,
 * with a crisp micro-replay on hover and full `sr-only` accessibility.
 */
export function OdometerNumber({
  displayValue,
  className = "",
}: {
  displayValue: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [entered, setEntered] = useState(false);
  const [replayOffset, setReplayOffset] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const f = window.requestAnimationFrame(() => setEntered(true));
      return () => window.cancelAnimationFrame(f);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setEntered(true);
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const triggerHoverReplay = () => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    setReplayOffset((v) => v + 1);
  };

  const chars = Array.from(displayValue);

  return (
    <span
      ref={ref}
      onMouseEnter={triggerHoverReplay}
      className={`inline-flex items-baseline tabular-nums ${className}`}
    >
      <span aria-hidden="true" className="inline-flex items-baseline">
        {chars.map((ch, idx) => {
          const digit = ch >= "0" && ch <= "9" ? Number(ch) : -1;
          if (digit < 0) {
            return (
              <span key={`sep-${idx}`} className="inline-block">
                {ch}
              </span>
            );
          }
          const targetIndex = entered ? digit : 0;
          const durationMs = 760 + idx * 110;
          return (
            <span
              key={`d-${idx}-${replayOffset}`}
              className="relative inline-block h-[1.06em] overflow-hidden align-bottom"
            >
              <span
                className="odometer-reel"
                style={{
                  transform: `translateY(-${targetIndex * 10}%)`,
                  transitionDuration: `${durationMs}ms`,
                  transitionDelay: `${idx * 45}ms`,
                }}
              >
                {DIGITS.map((d) => (
                  <span key={d} className="block h-[1.06em] leading-[1.06em]">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
      <span className="sr-only">{displayValue}</span>
    </span>
  );
}

/**
 * #039 / #416 Spring Sliding Pill indicator for filter navigation rows (e.g. `/du-an/`).
 * Measures the active `[aria-current="page"]` chip and glides a luminous backdrop behind it.
 */
export function SlidingPillNav({
  ariaLabel,
  children,
  className = "",
}: {
  ariaLabel: string;
  children: React.ReactNode;
  className?: string;
}) {
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav || typeof window === "undefined") return;

    const measure = () => {
      const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (!active) {
        setPill(null);
        return;
      }
      setPill({
        left: active.offsetLeft,
        top: active.offsetTop,
        width: active.offsetWidth,
        height: active.offsetHeight,
      });
    };

    const frame = window.requestAnimationFrame(measure);
    let ro: ResizeObserver | null = null;
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(measure);
      ro.observe(nav);
    }
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [children]);

  return (
    <nav ref={navRef} aria-label={ariaLabel} className={`relative flex flex-wrap gap-2 ${className}`}>
      {pill && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute z-0 rounded-full border border-site-accent/70 bg-site-accent/18 shadow-[0_0_20px_-4px_rgb(var(--site-accent-rgb)/0.65)] transition-all duration-300"
          style={{
            left: pill.left,
            top: pill.top,
            width: pill.width,
            height: pill.height,
            transitionTimingFunction: "var(--site-spring, cubic-bezier(0.34, 1.45, 0.64, 1))",
          }}
        />
      )}
      {children}
    </nav>
  );
}

/**
 * #421 Edge-Masked Decelerating Partner Logo Strip.
 * - For < 4 partners (and reduced-motion), renders a clean architectural grid preserving exact DOM order.
 * - For >= 4 partners, drifts smoothly with soft edge masks and glides to a gentle stop on hover
 *   while sharpening the hovered partner card.
 */
export function PartnerLogoMarquee({ partners }: { partners: Partner[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const hoveredRef = useRef(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const useMarquee = partners.length >= 4;

  useEffect(() => {
    if (!useMarquee || typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const track = trackRef.current;
    if (!track) return;

    let offset = 0;
    let speed = 34; // px per second
    let lastTime = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const targetSpeed = hoveredRef.current ? 0 : 34;
      // Smooth spring-like deceleration on hover (#421)
      speed += (targetSpeed - speed) * Math.min(1, dt * 6.5);

      const halfWidth = track.scrollWidth / 2;
      if (halfWidth > 0 && speed > 0.05) {
        offset = (offset + speed * dt) % halfWidth;
        track.style.transform = `translate3d(-${offset.toFixed(2)}px, 0, 0)`;
      }
      raf = window.requestAnimationFrame(step);
    };

    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [useMarquee, partners.length]);

  const renderCard = (partner: Partner, duplicate = false) => {
    const dimmed = hoveredId !== null && hoveredId !== partner.id;
    const inner = (
      <div
        className={`site-card flex h-full flex-col items-center justify-center gap-3 rounded-xl p-5 text-center backdrop-blur-sm transition-opacity duration-300 ${
          dimmed ? "opacity-55" : "opacity-100"
        }`}
      >
        <div className="flex h-16 w-full items-center justify-center">
          {partner.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={partner.logoUrl}
              alt={duplicate ? "" : partner.name}
              loading="lazy"
              decoding="async"
              className="max-h-14 w-auto max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <span className="text-xs font-semibold text-site-muted">{partner.name}</span>
          )}
        </div>
        <span className="text-xs font-medium text-site-text">{partner.name}</span>
      </div>
    );

    if (isSafeHttpUrl(partner.websiteUrl)) {
      return (
        <a
          href={partner.websiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={duplicate ? undefined : partner.name}
          tabIndex={duplicate ? -1 : undefined}
          className="block h-full"
        >
          {inner}
        </a>
      );
    }
    return inner;
  };

  if (!useMarquee) {
    return (
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {partners.map((partner) => (
          <li
            key={partner.id}
            className="js-reveal-item group"
            onMouseEnter={() => setHoveredId(partner.id)}
            onMouseLeave={() => setHoveredId(null)}
          >
            {renderCard(partner, false)}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div
      className="partner-marquee py-2"
      onMouseEnter={() => {
        hoveredRef.current = true;
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
        setHoveredId(null);
      }}
    >
      <div ref={trackRef} className="flex w-max items-stretch will-change-transform">
        {[0, 1].map((copyIdx) => (
          <ul
            key={copyIdx}
            aria-hidden={copyIdx === 1 ? "true" : undefined}
            className="flex shrink-0 items-stretch gap-4 pr-4"
          >
            {partners.map((partner) => (
              <li
                key={`${copyIdx}-${partner.id}`}
                className="group w-44 shrink-0 sm:w-52"
                onMouseEnter={() => setHoveredId(partner.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                {renderCard(partner, copyIdx === 1)}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
