"use client";

import { Children, useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getDictionary, type Locale } from "@/lib/i18n";

/**
 * UI-005 card carousel: scroll-snap track with arrow buttons; `rows` stacks items in columns (2×4 on the home page),
 * `autoplayMs` advances one page at a time and loops back to the start. Autoplay pauses on hover/focus.
 */
export function Carousel({ children, rows = 1, autoplayMs, label, locale = "vi" }: {
  children: React.ReactNode;
  rows?: 1 | 2;
  autoplayMs?: number;
  label: string;
  locale?: Locale;
}) {
  const d = getDictionary(locale);
  const track = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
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

  const scroll = useCallback((dir: 1 | -1, loop = false) => {
    const el = track.current;
    if (!el) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    if (dir === 1 && atEnd && loop) el.scrollTo({ left: 0, behavior: "smooth" });
    else el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
  }, []);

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
  }, [update]);

  useEffect(() => {
    if (!autoplayMs || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => scroll(1, true), autoplayMs);
    return () => window.clearInterval(id);
  }, [autoplayMs, paused, scroll]);

  const arrow = "absolute top-1/2 z-10 hidden h-[50px] w-[50px] -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-[#4A6EE0] shadow-[0_2px_10px_rgba(0,0,0,.2)] disabled:opacity-30 md:flex";

  return (
    <div
      className="relative"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <button type="button" aria-label={d.carousel.prev} onClick={() => scroll(-1)} disabled={!canPrev} className={`${arrow} -left-3 xl:-left-6`}>
        <ChevronLeft />
      </button>
      <div
        ref={track}
        className="grid snap-x snap-mandatory auto-cols-[calc((100%-16px)/2)] grid-flow-col gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] md:auto-cols-[calc((100%-40px)/3)] md:gap-5 lg:auto-cols-[calc((100%-60px)/4)] [&::-webkit-scrollbar]:hidden"
      >
        {columns.map((col, i) => (
          <div key={i} className="grid snap-start gap-4 md:gap-5" style={{ gridTemplateRows: `repeat(${col.length}, minmax(0, 1fr))` }}>
            {col}
          </div>
        ))}
      </div>
      <button type="button" aria-label={d.carousel.next} onClick={() => scroll(1)} disabled={!canNext} className={`${arrow} -right-3 xl:-right-6`}>
        <ChevronRight />
      </button>
    </div>
  );
}
