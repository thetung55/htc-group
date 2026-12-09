"use client";

import { useEffect, useRef, useState } from "react";
import { Play, X } from "lucide-react";
import { Carousel } from "./carousel";
import type { Video } from "@/types/content";
import { getDictionary, type Locale } from "@/lib/i18n";

/** UI-020 — video cards opening an MP4 player in a modal. */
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
          <button
            key={v.id}
            type="button"
            aria-label={d.video.watchAria(v.title)}
            onClick={(e) => {
              opener.current = e.currentTarget;
              setOpen(v);
            }}
            className="group block w-full text-left"
          >
            <span className="relative block aspect-video overflow-hidden rounded-lg bg-site-surface">
              {v.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={v.thumbnailUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
              ) : (
                // No thumbnail uploaded (Q-013): show the first frame of the video.
                <video src={`${v.videoUrl}#t=0.5`} preload="metadata" muted playsInline className="h-full w-full object-cover" />
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-black/30 transition-colors group-hover:bg-black/10">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-site-accent text-site-ink">
                  <Play size={24} fill="currentColor" aria-hidden />
                </span>
              </span>
            </span>
            <span className="mt-3 block text-sm font-medium uppercase text-site-text group-hover:text-site-accent">{v.title}</span>
          </button>
        ))}
      </Carousel>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={open.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 site-fade"
          onClick={(e) => e.target === e.currentTarget && setOpen(null)}
        >
          <div className="w-full max-w-4xl">
            <div className="mb-3 flex items-center justify-between gap-4">
              <p className="font-medium text-white">{open.title}</p>
              <button
                ref={closeBtn}
                type="button"
                onClick={() => setOpen(null)}
                className="flex items-center gap-1 rounded bg-site-accent px-3 py-1.5 text-sm font-medium text-site-ink"
              >
                <X size={16} aria-hidden /> {d.video.close}
              </button>
            </div>
            <video src={open.videoUrl!} controls autoPlay playsInline className="max-h-[75vh] w-full bg-black" />
          </div>
        </div>
      )}
    </>
  );
}
