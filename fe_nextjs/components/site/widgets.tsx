"use client";

import { useEffect, useRef, useState } from "react";
import { getDictionary, type Locale } from "@/lib/i18n";
import { OdometerNumber } from "./effects";

/** UI-021 — #426 architectural glowing stat counters with per-digit odometer reels. */
export function StatsCounter({
  stats,
  locale = "vi",
}: {
  stats: { value: number; label: string }[];
  locale?: Locale;
}) {
  const numLocale = locale === "en" ? "en-US" : "vi-VN";

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-4">
      {stats.map((s) => (
        <div
          key={s.label}
          className="site-card js-reveal-item group relative overflow-hidden rounded-2xl p-4 text-center backdrop-blur-sm sm:p-6"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-0 h-[2px] bg-gradient-to-r from-transparent via-site-accent/70 to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-100 sm:inset-x-6"
          />
          <p className="font-mono text-[26px] font-bold leading-none tracking-tight text-site-accent-text tabular-nums sm:text-[36px] md:text-[46px]">
            <OdometerNumber displayValue={`${s.value.toLocaleString(numLocale)}+`} />
          </p>
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-site-muted sm:mt-3 sm:text-xs sm:tracking-[0.14em] md:text-sm">
            {s.label}
          </p>
        </div>
      ))}
    </div>
  );
}

/**
 * "Vì sao lựa chọn chúng tôi" — architectural spotlight showcase with:
 * - #213 Auto-advancing filling progress segment (pauses smoothly on hover)
 * - #039 / #416 Spring sliding active highlight bar on the selector list
 */
export function ReasonsFader({ reasons }: { reasons: { title: string; text: string }[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const [indicator, setIndicator] = useState<{ top: number; height: number } | null>(null);

  useEffect(() => {
    if (paused || reasons.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % reasons.length), 5200);
    return () => window.clearInterval(id);
  }, [paused, reasons.length]);

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof window === "undefined") return;
    const measure = () => {
      const btn = list.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!btn) return;
      const li = btn.parentElement;
      if (!li) return;
      setIndicator({ top: li.offsetTop, height: li.offsetHeight });
    };
    const raf = window.requestAnimationFrame(measure);
    let ro: ResizeObserver | null = null;
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(measure);
      ro.observe(list);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [index, reasons.length]);

  return (
    <div
      className="grid gap-6 lg:grid-cols-12 lg:gap-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="site-card site-reason-bg relative flex min-h-56 flex-col justify-between overflow-hidden rounded-2xl p-5 sm:min-h-64 sm:p-8 md:p-10 lg:col-span-7"
        aria-live="polite"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
          style={{
            background: "linear-gradient(90deg, var(--site-accent) 0%, var(--site-warm) 55%, transparent 100%)",
          }}
        />

        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-site-accent/40 bg-site-accent/15 font-mono text-sm font-bold text-site-accent-text shadow-[0_0_16px_-6px_rgb(var(--site-accent-rgb)/0.6)] sm:h-11 sm:w-11">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="font-mono text-xs tracking-widest text-site-muted">
            {String(index + 1).padStart(2, "0")} / {String(reasons.length).padStart(2, "0")}
          </span>
        </div>

        <div key={index} className="site-fade mt-6 sm:mt-8">
          <h3 className="text-xl font-bold leading-snug tracking-tight text-site-accent-text sm:text-2xl md:text-[28px]">
            {reasons[index].title}
          </h3>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-site-muted sm:mt-4 sm:text-base">
            {reasons[index].text}
          </p>
        </div>

        {/* #213 Auto-advancing filling progress strip */}
        <div className="mt-6 flex gap-1.5 sm:mt-8" aria-hidden="true">
          {reasons.map((r, i) => (
            <span key={r.title} className="relative h-1 flex-1 overflow-hidden rounded-full bg-site-line">
              {i < index && <span className="absolute inset-0 rounded-full bg-site-accent/70" />}
              {i === index && (
                <span
                  key={`prog-${index}`}
                  data-paused={paused ? "true" : "false"}
                  className="reason-progress-bar absolute inset-0 rounded-full bg-gradient-to-r from-site-accent to-site-warm shadow-[0_0_10px_var(--site-accent)]"
                />
              )}
            </span>
          ))}
        </div>
      </div>

      <ul ref={listRef} className="relative grid gap-3 lg:col-span-5">
        {indicator && (
          <li
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 z-0 rounded-xl bg-site-accent shadow-[0_0_26px_-6px_rgb(var(--site-accent-rgb)/0.72)] transition-all duration-350"
            style={{
              top: indicator.top,
              height: indicator.height,
              transitionTimingFunction: "var(--site-spring, cubic-bezier(0.34, 1.45, 0.64, 1))",
            }}
          />
        )}
        {reasons.map((r, i) => {
          const active = i === index;
          return (
            <li key={r.title} className="relative z-10">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-pressed={active}
                className={`site-btn flex w-full items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left sm:gap-4 sm:px-5 sm:py-4 ${
                  active
                    ? `${indicator ? "border-transparent bg-transparent text-site-ink" : "border-site-accent bg-site-accent text-site-ink shadow-[0_0_24px_-6px_rgb(var(--site-accent-rgb)/0.65)]"}`
                    : "border-site-line bg-site-surface/80 text-site-text hover:border-site-accent/60 hover:bg-site-surface2"
                }`}
              >
                <span
                  className={`font-mono text-xs font-bold transition-colors ${
                    active ? "text-site-ink/80" : "text-site-accent-text"
                  }`}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-sm font-semibold tracking-wide">{r.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** UI-022 — #370 Timeline that lights up with scroll-triggered luminous beam & glowing milestone halos. */
export function Timeline({
  items,
  locale = "vi",
}: {
  items: { label: string; text: string | null }[];
  locale?: Locale;
}) {
  const d = getDictionary(locale);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [lit, setLit] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const f = window.requestAnimationFrame(() => setLit(true));
      return () => window.cancelAnimationFrame(f);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setLit(true);
        observer.disconnect();
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const pct = items.length > 1 ? (active / (items.length - 1)) * 100 : 100;
  const text = items[active]?.text;
  return (
    <div
      ref={wrapRef}
      className="site-card rounded-2xl p-5 backdrop-blur-sm sm:p-8 md:p-10"
    >
      {/* Luminous scroll-triggered progress beam */}
      <div className="relative mb-6 h-1.5 overflow-hidden rounded-full bg-site-line/90 sm:mx-4 sm:mb-8">
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-site-accent/40 via-site-warm/30 to-transparent transition-all duration-1000 ease-out"
          style={{ width: lit ? "100%" : "0%" }}
        />
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-site-accent via-site-accent to-site-warm shadow-[0_0_16px_var(--site-accent)] transition-all duration-500"
          style={{
            width: `${pct}%`,
            transitionTimingFunction: "var(--site-spring, cubic-bezier(0.34, 1.45, 0.64, 1))",
          }}
        />
      </div>

      {/* Responsive single-DOM milestone controls: 2-col cards on mobile, equal-width columns on sm+ */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none sm:gap-4">
        {items.map((it, i) => {
          const isCurrent = i === active;
          const isReached = i <= active;
          return (
            <button
              key={it.label}
              type="button"
              onClick={() => setActive(i)}
              aria-pressed={isCurrent}
              className={`group flex flex-col items-center gap-2.5 rounded-xl border px-3 py-3 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-accent sm:border-transparent sm:bg-transparent sm:px-2 sm:py-1 ${
                isCurrent
                  ? "border-site-accent/60 bg-site-accent/10 sm:border-transparent sm:bg-transparent"
                  : "border-site-line/70 bg-site-bg/40 hover:border-site-accent/40 sm:border-transparent sm:bg-transparent"
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-2 rounded-full bg-site-accent/25 blur-xs transition-opacity duration-300"
                  />
                )}
                <span
                  className={`relative block h-4 w-4 rounded-full border-4 transition-all duration-300 sm:h-5 sm:w-5 ${
                    isReached
                      ? "border-site-accent bg-site-accent shadow-[0_0_14px_var(--site-accent)]"
                      : "border-site-line bg-site-bg group-hover:border-site-accent/70"
                  } ${isCurrent ? "scale-120" : "group-hover:scale-110"}`}
                />
              </span>
              <span
                className={`text-xs font-medium leading-snug transition-colors sm:text-sm ${
                  isCurrent ? "font-semibold text-site-accent-text" : "text-site-muted group-hover:text-site-text"
                }`}
              >
                {it.label}
              </span>
            </button>
          );
        })}
      </div>

      <p key={active} className="site-fade mx-auto mt-8 max-w-3xl text-center text-sm leading-relaxed text-site-muted sm:mt-10 sm:text-base">
        {text ?? d.about.updating}
      </p>
    </div>
  );
}
