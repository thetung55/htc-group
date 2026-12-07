"use client";

import { useEffect, useRef, useState } from "react";

/** UI-021 — numbers count up once the strip scrolls into view. */
export function StatsCounter({ stats }: { stats: { value: number; label: string }[] }) {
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
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / 1500);
        setProgress(1 - Math.pow(1 - p, 3));
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.3 });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className="grid grid-cols-2 gap-8 md:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="text-center">
          <p className="text-[40px] font-bold leading-none text-site-accent md:text-[48px]">
            <span aria-hidden>{Math.round(s.value * progress).toLocaleString("vi-VN")}+</span>
            <span className="sr-only">{s.value.toLocaleString("vi-VN")}+</span>
          </p>
          <p className="mt-3 text-sm font-medium uppercase tracking-wide text-white">{s.label}</p>
        </div>
      ))}
    </div>
  );
}

/** "Vì sao lựa chọn chúng tôi" — reasons that fade in turn (slide-fade, 5 s), selectable by hand. */
export function ReasonsFader({ reasons }: { reasons: { title: string; text: string }[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || reasons.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % reasons.length), 5000);
    return () => window.clearInterval(id);
  }, [paused, reasons.length]);

  return (
    <div className="grid gap-8 md:grid-cols-2" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="flex min-h-56 flex-col justify-center rounded-lg bg-[radial-gradient(circle_at_30%_30%,#4a3500,#111_70%)] p-8" aria-live="polite">
        <p key={index} className="site-fade">
          <span className="block text-2xl font-bold text-site-accent">{reasons[index].title}</span>
          <span className="mt-4 block leading-relaxed text-site-muted">{reasons[index].text}</span>
        </p>
      </div>
      <ul className="grid gap-3">
        {reasons.map((r, i) => (
          <li key={r.title}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-pressed={i === index}
              className={`w-full rounded-lg border px-5 py-4 text-left transition-colors ${
                i === index ? "border-site-accent bg-site-accent text-site-ink" : "border-site-line bg-site-surface text-white hover:border-site-accent"
              }`}
            >
              <span className="text-sm font-bold">{String(i + 1).padStart(2, "0")}. {r.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** UI-022 — 4 milestones on a progress bar; clicking one shows its text. */
export function Timeline({ items }: { items: { label: string; text: string | null }[] }) {
  const [active, setActive] = useState(0);
  const pct = items.length > 1 ? (active / (items.length - 1)) * 100 : 100;
  const text = items[active]?.text;
  return (
    <div>
      <div className="relative mx-4 mb-12 mt-6 h-1 rounded bg-neutral-700">
        <div className="absolute inset-y-0 left-0 rounded bg-site-accent transition-all duration-500" style={{ width: `${pct}%` }} />
        {items.map((it, i) => (
          <button
            key={it.label}
            type="button"
            onClick={() => setActive(i)}
            aria-pressed={i === active}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${items.length > 1 ? (i / (items.length - 1)) * 100 : 50}%` }}
          >
            <span className={`block h-5 w-5 rounded-full border-4 ${i <= active ? "border-site-accent bg-site-accent" : "border-neutral-600 bg-site-bg"}`} />
            <span className={`absolute left-1/2 top-7 w-28 -translate-x-1/2 text-center text-xs sm:w-36 sm:text-sm ${i === active ? "text-site-accent" : "text-white"}`}>
              {it.label}
            </span>
          </button>
        ))}
      </div>
      <p key={active} className="site-fade mx-auto mt-16 max-w-3xl text-center leading-relaxed text-site-muted">
        {text ?? "Nội dung đang được cập nhật."}
      </p>
    </div>
  );
}
