"use client";

import { useEffect, useRef, useState } from "react";
import { getDictionary, type Locale } from "@/lib/i18n";

/** UI-021 — architectural glowing stat counters counting up once the strip enters view. */
export function StatsCounter({
  stats,
  locale = "vi",
}: {
  stats: { value: number; label: string }[];
  locale?: Locale;
}) {
  const numLocale = locale === "en" ? "en-US" : "vi-VN";
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      frame = requestAnimationFrame(() => setProgress(1));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / 1400);
          setProgress(1 - Math.pow(1 - p, 3));
          if (p < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
      {stats.map((s) => (
        <div
          key={s.label}
          className="site-card js-reveal-item group relative overflow-hidden rounded-2xl p-6 text-center backdrop-blur-sm"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-[2px] bg-gradient-to-r from-transparent via-site-accent/70 to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-100"
          />
          <p className="font-mono text-[38px] font-bold leading-none tracking-tight text-site-accent-text tabular-nums md:text-[48px]">
            <span aria-hidden>{Math.round(s.value * progress).toLocaleString(numLocale)}+</span>
            <span className="sr-only">{s.value.toLocaleString(numLocale)}+</span>
          </p>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-site-muted sm:text-sm">
            {s.label}
          </p>
        </div>
      ))}
    </div>
  );
}

/** "Vì sao lựa chọn chúng tôi" — architectural spotlight showcase with interactive selector list. */
export function ReasonsFader({ reasons }: { reasons: { title: string; text: string }[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || reasons.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % reasons.length), 5200);
    return () => window.clearInterval(id);
  }, [paused, reasons.length]);

  return (
    <div
      className="grid gap-6 lg:grid-cols-12 lg:gap-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="site-reason-bg relative flex min-h-64 flex-col justify-between overflow-hidden rounded-2xl border border-site-line p-8 md:p-10 lg:col-span-7"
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
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-site-accent/40 bg-site-accent/15 font-mono text-sm font-bold text-site-accent-text">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="font-mono text-xs tracking-widest text-site-muted">
            {String(index + 1).padStart(2, "0")} / {String(reasons.length).padStart(2, "0")}
          </span>
        </div>

        <div key={index} className="site-fade mt-8">
          <h3 className="text-2xl font-bold leading-snug tracking-tight text-site-accent-text md:text-[28px]">
            {reasons[index].title}
          </h3>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-site-muted">
            {reasons[index].text}
          </p>
        </div>

        <div className="mt-8 flex gap-1.5" aria-hidden="true">
          {reasons.map((r, i) => (
            <span
              key={r.title}
              className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                i === index ? "bg-site-accent shadow-[0_0_10px_var(--site-accent)]" : "bg-site-line"
              }`}
            />
          ))}
        </div>
      </div>

      <ul className="grid gap-3 lg:col-span-5">
        {reasons.map((r, i) => {
          const active = i === index;
          return (
            <li key={r.title}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-pressed={active}
                className={`site-btn flex w-full items-center gap-4 rounded-xl border px-5 py-4 text-left ${
                  active
                    ? "border-site-accent bg-site-accent text-site-ink shadow-[0_0_24px_-6px_rgb(var(--site-accent-rgb)/0.65)]"
                    : "border-site-line bg-site-surface/80 text-site-text hover:border-site-accent/60 hover:bg-site-surface2"
                }`}
              >
                <span
                  className={`font-mono text-xs font-bold ${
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

/** UI-022 — 4 milestones on an illuminated progress track; clicking one reveals its details. */
export function Timeline({
  items,
  locale = "vi",
}: {
  items: { label: string; text: string | null }[];
  locale?: Locale;
}) {
  const d = getDictionary(locale);
  const [active, setActive] = useState(0);
  const pct = items.length > 1 ? (active / (items.length - 1)) * 100 : 100;
  const text = items[active]?.text;
  return (
    <div className="rounded-2xl border border-site-line bg-site-surface/70 p-6 backdrop-blur-sm sm:p-10">
      <div className="relative mx-6 mb-14 mt-6 h-1 rounded-full bg-site-line">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-site-accent shadow-[0_0_14px_var(--site-accent)] transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
        {items.map((it, i) => (
          <button
            key={it.label}
            type="button"
            onClick={() => setActive(i)}
            aria-pressed={i === active}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-site-accent"
            style={{ left: `${items.length > 1 ? (i / (items.length - 1)) * 100 : 50}%` }}
          >
            <span
              className={`block h-5 w-5 rounded-full border-4 transition-all duration-300 ${
                i <= active
                  ? "border-site-accent bg-site-accent shadow-[0_0_12px_var(--site-accent)]"
                  : "border-site-line bg-site-bg hover:border-site-accent/60"
              }`}
            />
            <span
              className={`absolute left-1/2 top-7 w-28 -translate-x-1/2 text-center text-xs font-medium sm:w-36 sm:text-sm ${
                i === active ? "text-site-accent-text" : "text-site-muted"
              }`}
            >
              {it.label}
            </span>
          </button>
        ))}
      </div>
      <p key={active} className="site-fade mx-auto mt-16 max-w-3xl text-center leading-relaxed text-site-muted">
        {text ?? d.about.updating}
      </p>
    </div>
  );
}
