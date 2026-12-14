"use client";

import { useEffect, useRef, useState } from "react";
import { Play, X } from "lucide-react";
import { Carousel } from "./carousel";
import type { Video } from "@/types/content";
import { getDictionary, type Locale } from "@/lib/i18n";

/** UI-020 — video showcase cards with glowing play trigger opening an MP4 modal player. */
export function VideoGallery({ videos, locale = "vi" }: { videos: Video[]; locale?: Locale }) {
  const d = getDictionary(locale);
  const playable = videos.filter((v) => v.videoUrl);
  const [open, setOpen] = useState<Video | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      opener.current?.focus();
    };
  }, [open]);

  if (playable.length === 0) return null;

  return (
    <>
      <Carousel label={d.home.videos} locale={locale}>
        {playable.map((v) => (
          <div key={v.id} className="video-backlit-wrap h-full">
            <span aria-hidden="true" className="video-backlit-glow" />
            <button
              type="button"
              aria-label={d.video.watchAria(v.title)}
              onClick={(e) => {
                opener.current = e.currentTarget;
                setOpen(v);
              }}
              className="site-card group relative z-10 flex h-full w-full flex-col overflow-hidden rounded-xl text-left backdrop-blur-md"
            >
              <span className="relative block aspect-video w-full overflow-hidden bg-site-bg">
                {v.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={v.thumbnailUrl}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                  />
                ) : (
                  // No thumbnail uploaded (Q-013): show the first frame of the video.
                  <video
                    src={`${v.videoUrl}#t=0.5`}
                    preload="metadata"
                    muted
                    playsInline
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                  />
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-black/35 transition-colors duration-300 group-hover:bg-black/15">
                  <span className="site-glass-btn flex h-14 w-14 items-center justify-center rounded-full border border-white/35 bg-site-accent/95 text-site-ink shadow-[0_0_28px_rgb(var(--site-accent-rgb)/0.72)] backdrop-blur-md transition-transform duration-300 group-hover:scale-115">
                    <Play
                      size={22}
                      fill="currentColor"
                      className="translate-x-0.5 transition-transform duration-300 group-hover:scale-105"
                      aria-hidden
                    />
                  </span>
                </span>
              </span>
              <span className="block p-4 text-sm font-semibold uppercase leading-snug text-site-text transition-colors group-hover:text-site-accent-text">
                {v.title}
              </span>
            </button>
          </div>
        ))}
      </Carousel>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={open.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm site-fade"
          onClick={(e) => e.target === e.currentTarget && setOpen(null)}
        >
          <div className="w-full max-w-4xl overflow-hidden rounded-2xl border border-site-accent/35 bg-site-bg p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-4">
              <p className="font-semibold text-site-text">{open.title}</p>
              <button
                ref={closeBtn}
                type="button"
                onClick={() => setOpen(null)}
                className="site-btn flex items-center gap-1.5 rounded-full bg-site-accent px-3.5 py-1.5 text-sm font-semibold text-site-ink hover:bg-site-accent2"
              >
                <X size={16} aria-hidden /> {d.video.close}
              </button>
            </div>
            <video src={open.videoUrl!} controls autoPlay playsInline className="max-h-[75vh] w-full rounded-xl bg-black" />
          </div>
        </div>
      )}
    </>
  );
}
