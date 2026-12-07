"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";

/* eslint-disable @next/next/no-img-element */

/** UI-013 — large image + thumbnail row; the active thumbnail has a yellow border. */
export function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const [active, setActive] = useState(0);
  if (images.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-lg bg-site-surface text-site-muted">
        <ImageOff size={40} aria-label="Chưa có ảnh" />
      </div>
    );
  }
  return (
    <div>
      <div className="aspect-square overflow-hidden rounded-lg bg-black">
        <img src={images[active]} alt={alt} className="h-full w-full object-contain" fetchPriority="high" />
      </div>
      {images.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((src, i) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Ảnh ${i + 1}`}
                aria-current={i === active}
                className={`block h-[78px] w-[78px] overflow-hidden rounded border-2 bg-black ${i === active ? "border-site-accent" : "border-transparent opacity-70 hover:opacity-100"}`}
              >
                <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
