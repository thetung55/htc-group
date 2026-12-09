"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Banner } from "@/types/content";
import { isRemovedProductUrl } from "@/lib/public-product-guard";
import { getDictionary, localizedHref, type Locale } from "@/lib/i18n";

/* eslint-disable @next/next/no-img-element */

/** UI-005 banner variant: one slide per frame, round arrows, dots; autoplay 5 s. */
export function BannerSlider({ banners, locale = "vi" }: { banners: Banner[]; locale?: Locale }) {
  const slides = banners.filter((b) => b.imageUrl);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const d = getDictionary(locale);

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), 5000);
    return () => window.clearInterval(id);
  }, [count, paused]);

  if (count === 0) return null;
  const go = (i: number) => setIndex((i + count) % count);
  const arrow = "absolute top-1/2 z-10 flex h-[50px] w-[50px] -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-[#4A6EE0] shadow-[0_2px_10px_rgba(0,0,0,.2)]";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Banner"
      className="relative overflow-hidden bg-site-surface"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex transition-transform duration-700 ease-out" style={{ transform: `translateX(-${index * 100}%)` }}>
        {slides.map((b, i) => {
          const img = (
            <img
              src={b.imageUrl!}
              alt={b.title ?? `Banner ${i + 1}`}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : undefined}
              className="block w-full shrink-0 object-cover"
            />
          );
          const trimmedLink = b.linkUrl?.trim() ?? "";
          const safeLink =
            trimmedLink && !trimmedLink.startsWith("//") && !isRemovedProductUrl(trimmedLink)
              ? localizedHref(trimmedLink, locale)
              : null;
          return (
            <div key={b.id} className="w-full shrink-0" aria-hidden={i !== index}>
              {safeLink ? <Link href={safeLink} tabIndex={i === index ? 0 : -1}>{img}</Link> : img}
            </div>
          );
        })}
      </div>
      {count > 1 && (
        <>
          <button type="button" aria-label={d.carousel.bannerPrev} onClick={() => go(index - 1)} className={`${arrow} left-3 md:left-6`}>
            <ChevronLeft />
          </button>
          <button type="button" aria-label={d.carousel.bannerNext} onClick={() => go(index + 1)} className={`${arrow} right-3 md:right-6`}>
            <ChevronRight />
          </button>
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
            {slides.map((b, i) => (
              <button
                key={b.id}
                type="button"
                aria-label={`Banner ${i + 1}`}
                aria-current={i === index}
                onClick={() => go(i)}
                className={`h-3 w-3 rounded-full ${i === index ? "bg-[#4A6EE0]" : "bg-white/70"}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
