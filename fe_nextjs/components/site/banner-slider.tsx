"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ChevronLeft, ChevronRight, Pause, Play, Sparkles } from "lucide-react";
import type { Banner } from "@/types/content";
import { isRemovedProductUrl } from "@/lib/public-product-guard";
import { getDictionary, localizedHref, type Locale } from "@/lib/i18n";
import { useBarLightsEnabled } from "@/lib/bar-lighting";
import { BannerStageLights } from "./banner-stage-lights";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/* eslint-disable @next/next/no-img-element */

function MarqueeStrip({
  items,
  ariaLabel,
  pauseLabel,
  playLabel,
}: {
  items: readonly string[];
  ariaLabel: string;
  pauseLabel: string;
  playLabel: string;
}) {
  const [tickerPaused, setTickerPaused] = useState(false);

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      className="relative z-20 border-y border-site-accent/35 bg-site-bg/92 backdrop-blur-md"
    >
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => setTickerPaused((p) => !p)}
          aria-pressed={tickerPaused}
          aria-label={tickerPaused ? playLabel : pauseLabel}
          title={tickerPaused ? playLabel : pauseLabel}
          className="site-btn ml-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-site-line bg-site-surface text-site-muted hover:border-site-accent hover:text-site-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-accent md:ml-6 motion-reduce:hidden"
        >
          {tickerPaused ? <Play size={13} aria-hidden /> : <Pause size={13} aria-hidden />}
        </button>

        <div
          className="site-marquee flex-1 py-2.5 md:py-3.5"
          data-paused={tickerPaused ? "true" : "false"}
        >
          <div className="site-marquee-track items-center">
            {[0, 1].map((dupIndex) => (
              <div
                key={dupIndex}
                aria-hidden={dupIndex === 1 ? "true" : undefined}
                className="flex shrink-0 items-center"
              >
                {items.map((text, itemIdx) => (
                  <span
                    key={`${dupIndex}-${itemIdx}`}
                    className="inline-flex items-center gap-3 px-3.5 text-[11px] font-semibold tracking-[0.14em] text-site-text uppercase md:gap-4 md:px-5 md:text-[13px] md:tracking-[0.18em]"
                  >
                    <span
                      className="inline-block h-1.5 w-1.5 rotate-45 bg-site-accent shadow-[0_0_10px_var(--site-accent)]"
                      aria-hidden
                    />
                    <span>{text}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Hero Banner Slider with:
 * - Dynamic theme accent controls (inherits configurable --site-accent)
 * - GSAP ScrollTrigger parallax on slide imagery + subtle pointer spotlight
 * - Integrated running marquee strip introducing Bar / Beer Garden / Party design specialties
 * - Strictly preserves valid banner links only (product URLs stripped via isRemovedProductUrl)
 */
export function BannerSlider({ banners, locale = "vi" }: { banners: Banner[]; locale?: Locale }) {
  const slides = banners.filter((b) => b.imageUrl);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [lightsOn] = useBarLightsEnabled();
  const sectionRef = useRef<HTMLElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const count = slides.length;
  const d = getDictionary(locale);

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), 5500);
    return () => window.clearInterval(id);
  }, [count, paused]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 768px)",
          finePointer: "(hover: hover) and (pointer: fine)",
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { isDesktop, finePointer, reduceMotion } = context.conditions ?? {};
          if (reduceMotion) return;

          // Hero entrance once on mount (GPU transform + opacity only)
          gsap.fromTo(
            ".js-hero-media-frame",
            { scale: 1.05 },
            { scale: 1, duration: 1.15, ease: "power3.out", clearProps: "scale" },
          );

          gsap.fromTo(
            ".js-hero-badge",
            { y: 14, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.75, ease: "power3.out", delay: 0.15 },
          );

          // Scroll-driven parallax on the media wrapper (never on text)
          if (isDesktop && sectionRef.current) {
            gsap.to(".js-hero-parallax", {
              yPercent: 14,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top top",
                end: "bottom top",
                scrub: 0.7,
              },
            });
          }

          // Smooth pointer-reactive neon spotlight using gsap.quickTo()
          if (finePointer && sectionRef.current && spotlightRef.current) {
            const el = sectionRef.current;
            const spot = spotlightRef.current;
            const xTo = gsap.quickTo(spot, "x", { duration: 0.45, ease: "power3.out" });
            const yTo = gsap.quickTo(spot, "y", { duration: 0.45, ease: "power3.out" });

            const onMove = (e: PointerEvent) => {
              const rect = el.getBoundingClientRect();
              xTo(e.clientX - rect.left - 180);
              yTo(e.clientY - rect.top - 180);
            };

            el.addEventListener("pointermove", onMove, { passive: true });
            return () => el.removeEventListener("pointermove", onMove);
          }
        },
      );

      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  // Graceful architectural brand hero when no banner images are uploaded yet
  if (count === 0) {
    return (
      <section ref={sectionRef} aria-label="Banner" className="relative overflow-hidden border-b border-site-line site-hero-bg">
        <BannerStageLights />
        <div className="site-container relative z-20 py-16 md:py-24">
          <div className="js-hero-badge max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-site-accent/40 bg-site-surface/80 px-4 py-1.5 text-xs font-semibold tracking-[0.16em] text-site-accent-text uppercase">
              <Sparkles size={13} className="text-site-accent" aria-hidden />
              {d.home.heroBadge}
            </span>
            <p className="mt-5 text-3xl font-bold tracking-tight text-site-text sm:text-4xl lg:text-5xl lg:leading-[1.12]">
              {d.home.heroHeadline}
            </p>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-site-muted md:text-lg">
              {d.home.heroLead}
            </p>
          </div>
        </div>
        <MarqueeStrip
          items={d.home.marqueeItems}
          ariaLabel={d.home.marqueeAria}
          pauseLabel={d.carousel.pauseTicker}
          playLabel={d.carousel.playTicker}
        />
      </section>
    );
  }

  const safeIndex = index % count;
  const activeSlide = slides[safeIndex];
  const go = (i: number) => setIndex((i + count) % count);
  const arrow =
    "site-btn site-glass-btn absolute top-[38%] z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md hover:border-site-accent hover:bg-site-accent hover:text-site-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-accent sm:top-1/2 sm:h-11 sm:w-11 md:h-12 md:w-12";
  const onGlassMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${(((e.clientX - r.left) / (r.width || 1)) * 100).toFixed(1)}%`);
    e.currentTarget.style.setProperty("--my", `${(((e.clientY - r.top) / (r.height || 1)) * 100).toFixed(1)}%`);
  };

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Banner"
      className="relative overflow-hidden bg-site-bg"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Main slide viewport with subtle GSAP scroll parallax */}
      <div className="relative overflow-hidden">
        {/* Pointer-reactive subtle bar glow (follows global bar lights switch) */}
        <div
          ref={spotlightRef}
          aria-hidden="true"
          className={`pointer-events-none absolute left-0 top-0 z-10 hidden h-[360px] w-[360px] rounded-full blur-3xl transition-opacity duration-500 md:block ${
            lightsOn ? "opacity-40" : "opacity-0"
          }`}
          style={{
            background: "radial-gradient(circle, rgb(var(--site-accent-rgb) / 0.32) 0%, transparent 70%)",
          }}
        />

        <div className="js-hero-parallax will-change-transform">
          <div className="js-hero-media-frame">
            <div
              className="flex transition-transform duration-700 ease-out"
              style={{ transform: `translateX(-${safeIndex * 100}%)` }}
            >
              {slides.map((b, i) => {
                const img = (
                  <img
                    src={b.imageUrl!}
                    alt={b.title ?? `Banner ${i + 1}`}
                    loading={i === 0 ? "eager" : "lazy"}
                    fetchPriority={i === 0 ? "high" : undefined}
                    className="block aspect-[4/3] min-h-[290px] max-h-[78vh] w-full shrink-0 object-cover sm:aspect-[16/9] sm:min-h-[360px] lg:aspect-[21/9]"
                  />
                );
                const trimmedLink = b.linkUrl?.trim() ?? "";
                const safeLink =
                  trimmedLink && !trimmedLink.startsWith("//") && !isRemovedProductUrl(trimmedLink)
                    ? localizedHref(trimmedLink, locale)
                    : null;
                return (
                  <div key={b.id} className="relative w-full shrink-0" aria-hidden={i !== safeIndex}>
                    {safeLink ? (
                      <Link href={safeLink} tabIndex={i === safeIndex ? 0 : -1} className="block">
                        {img}
                      </Link>
                    ) : (
                      img
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Architectural gradient scrim for clean contrast at the bottom edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/78 via-black/20 to-black/35"
        />

        {/* Bar & Karaoke DMX moving-head floodlights, color washes, and laser rays */}
        <BannerStageLights />

        {/* Editorial badge + active slide title aligned on equal container edges */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 pb-10 sm:pb-12 md:pb-14">
          <div className="site-container flex flex-col gap-2.5 md:flex-row md:items-end md:justify-between md:gap-3">
            <div className="js-hero-badge max-w-2xl">
              <span className="site-sheen inline-flex max-w-full items-center gap-2 rounded-xl border border-site-accent/50 bg-black/65 px-3 py-1.5 text-[10px] font-semibold leading-snug tracking-[0.12em] text-white uppercase backdrop-blur-md sm:rounded-full sm:px-3.5 sm:py-1 sm:text-[11px] sm:tracking-[0.16em]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-site-accent shadow-[0_0_8px_var(--site-accent)]" aria-hidden />
                <span>{d.home.heroBadge}</span>
              </span>
              {activeSlide?.title && (
                <div className="overflow-hidden">
                  <p
                    key={activeSlide.id}
                    className="site-fade mt-2 line-clamp-2 text-base font-bold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)] sm:mt-2.5 sm:text-2xl md:text-3xl"
                  >
                    {activeSlide.title}
                  </p>
                </div>
              )}
            </div>

            {count > 1 && (
              <div className="hidden items-center gap-2 rounded-full border border-white/20 bg-black/55 px-3.5 py-1.5 font-mono text-xs text-white/90 backdrop-blur-md md:mr-16 md:inline-flex 2xl:mr-0">
                <span className="font-bold text-site-accent">{String(safeIndex + 1).padStart(2, "0")}</span>
                <span className="opacity-50">/</span>
                <span>{String(count).padStart(2, "0")}</span>
              </div>
            )}
          </div>
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              aria-label={d.carousel.bannerPrev}
              onClick={() => go(safeIndex - 1)}
              onPointerMove={onGlassMove}
              className={`${arrow} left-2.5 sm:left-4 md:left-6`}
            >
              <ChevronLeft size={18} className="sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              aria-label={d.carousel.bannerNext}
              onClick={() => go(safeIndex + 1)}
              onPointerMove={onGlassMove}
              className={`${arrow} right-2.5 sm:right-4 md:right-6`}
            >
              <ChevronRight size={18} className="sm:h-5 sm:w-5" />
            </button>
            <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 sm:bottom-4">
              {slides.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`Banner ${i + 1}`}
                  aria-current={i === safeIndex}
                  onClick={() => go(i)}
                  className={`h-2.5 rounded-full transition-all duration-300 ${
                    i === safeIndex
                      ? "w-8 bg-site-accent shadow-[0_0_12px_var(--site-accent)]"
                      : "w-2.5 bg-white/55 hover:bg-white/85"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Running ticker introducing Bar / Beer Garden / Party spatial design */}
      <MarqueeStrip
        items={d.home.marqueeItems}
        ariaLabel={d.home.marqueeAria}
        pauseLabel={d.carousel.pauseTicker}
        playLabel={d.carousel.playTicker}
      />
    </section>
  );
}
