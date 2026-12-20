"use client";

import { Children, useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { getDictionary, type Locale } from "@/lib/i18n";

/**
 * Horizontal scroll-snap card carousel with dynamic theme-accent controls.
 * Supports 1 or 2 stacked rows per column, optional autoplay with hover/focus pause,
 * and automatic prefers-reduced-motion handling.
 */
export function Carousel({
  children,
  rows = 1,
  desktopColumns = 4,
  autoplayMs,
  label,
  locale = "vi",
}: {
  children: React.ReactNode;
  rows?: 1 | 2;
  desktopColumns?: 2 | 3 | 4;
  autoplayMs?: number;
  label: string;
  locale?: Locale;
}) {
  const d = getDictionary(locale);
  const track = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const [paused, setPaused] = useState(false);
  const autoplayDirection = useRef<1 | -1>(1);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const items = Children.toArray(children);
  const columns: React.ReactNode[][] = [];
  for (let i = 0; i < items.length; i += rows) columns.push(items.slice(i, i + rows));

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  const scroll = useCallback((dir: 1 | -1, automatic = false) => {
    const el = track.current;
    if (!el) return;
    if (el.scrollWidth <= el.clientWidth + 4) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    const atStart = el.scrollLeft <= 4;
    if (automatic) {
      if (atEnd) autoplayDirection.current = -1;
      else if (atStart) autoplayDirection.current = 1;
      dir = autoplayDirection.current;
    }

    const first = el.children[0] as HTMLElement | undefined;
    const second = el.children[1] as HTMLElement | undefined;
    const step = autoplayMs && first && second ? second.offsetLeft - first.offsetLeft : el.clientWidth * 0.85;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    el.scrollBy({ left: dir * step, behavior });
  }, [autoplayMs]);

  useEffect(() => {
    update();
    const el = track.current;
    if (!el) return;
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update, columns.length]);

  useEffect(() => {
    if (!autoplayMs || paused || hovered || focused || touching || (!canPrev && !canNext)) return;
    const id = window.setInterval(() => {
      if (!document.hidden && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) scroll(1, true);
    }, autoplayMs);
    return () => window.clearInterval(id);
  }, [autoplayMs, paused, hovered, focused, touching, canPrev, canNext, scroll]);

  const trackColsClass =
    desktopColumns === 2
      ? "auto-cols-[88%] gap-4 sm:auto-cols-[calc((100%-16px)/2)] md:auto-cols-[calc((100%-24px)/2)] md:gap-6 lg:auto-cols-[calc((100%-28px)/2)] lg:gap-7"
      : desktopColumns === 3
        ? "auto-cols-[82%] gap-4 sm:auto-cols-[calc((100%-16px)/2)] md:auto-cols-[calc((100%-40px)/3)] md:gap-5"
        : "auto-cols-[82%] gap-4 sm:auto-cols-[calc((100%-16px)/2)] md:auto-cols-[calc((100%-40px)/3)] md:gap-5 lg:auto-cols-[calc((100%-60px)/4)]";

  const arrow =
    "site-btn absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-site-line bg-site-bg/90 text-site-text shadow-lg backdrop-blur-md hover:border-site-accent hover:bg-site-accent hover:text-site-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-accent disabled:pointer-events-none disabled:opacity-25 md:flex";

  return (
    <div
      className="relative"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}
      onTouchStart={() => setTouching(true)}
      onTouchEnd={() => setTouching(false)}
      onTouchCancel={() => setTouching(false)}
    >
      <button
        type="button"
        aria-label={d.carousel.prev}
        onClick={() => scroll(-1)}
        disabled={!canPrev}
        className={`${arrow} -left-3 xl:-left-5`}
      >
        <ChevronLeft size={20} />
      </button>
      <div
        ref={track}
        data-desktop-columns={desktopColumns}
        className={`grid snap-x snap-mandatory grid-flow-col overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${trackColsClass}`}
      >
        {columns.map((col, i) => (
          <div
            key={i}
            className="grid snap-start gap-4 md:gap-5"
            style={{ gridTemplateRows: `repeat(${col.length}, minmax(0, 1fr))` }}
          >
            {col}
          </div>
        ))}
      </div>
      <button
        type="button"
        aria-label={d.carousel.next}
        onClick={() => scroll(1)}
        disabled={!canNext}
        className={`${arrow} -right-3 xl:-right-5`}
      >
        <ChevronRight size={20} />
      </button>
      {autoplayMs && (canPrev || canNext) && (
        <div className="mt-2 flex justify-end motion-reduce:hidden">
          <button type="button" aria-label={paused ? d.carousel.playSlides : d.carousel.pauseSlides} onClick={() => setPaused((value) => !value)}
            className="site-btn inline-flex min-h-10 items-center gap-2 rounded-full border border-site-line bg-site-bg/80 px-3 text-xs font-medium text-site-muted hover:text-site-accent-text focus-visible:outline-2 focus-visible:outline-site-accent">
            {paused ? <Play size={13} aria-hidden /> : <Pause size={13} aria-hidden />}
            {paused ? d.carousel.playSlides : d.carousel.pauseSlides}
          </button>
        </div>
      )}
    </div>
  );
}
