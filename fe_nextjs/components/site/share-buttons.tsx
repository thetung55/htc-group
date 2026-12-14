"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { FacebookIcon, LinkedinIcon, XIcon } from "./icons";

/** UI-015 — Facebook, X (Twitter), LinkedIn, copy link. */
export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    { label: "Chia sẻ lên Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, icon: <FacebookIcon /> },
    { label: "Chia sẻ lên X (Twitter)", href: `https://twitter.com/intent/tweet?url=${u}&text=${t}`, icon: <XIcon size={16} /> },
    { label: "Chia sẻ lên LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, icon: <LinkedinIcon /> },
  ];
  const btn =
    "site-btn relative flex h-9 w-9 items-center justify-center rounded-full border border-site-line bg-site-surface text-site-text hover:border-site-accent hover:bg-site-accent hover:text-site-ink";

  return (
    <div className="flex items-center gap-2">
      <span className="mr-1 text-sm text-site-muted">Chia sẻ:</span>
      {links.map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={l.label} title={l.label} className={btn}>
          {l.icon}
        </a>
      ))}
      <div className="relative">
        <button
          type="button"
          aria-label="Sao chép liên kết"
          title={copied ? "Đã sao chép" : "Sao chép liên kết"}
          className={`${btn} ${copied ? "share-copy-gleam site-sheen border-site-accent bg-site-accent text-site-ink shadow-[0_0_16px_-4px_rgb(var(--site-accent-rgb)/0.7)]" : ""}`}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            } catch {
              /* clipboard not available */
            }
          }}
        >
          {copied ? <Check size={16} /> : <Link2 size={16} />}
        </button>
        {copied && (
          <span
            aria-hidden="true"
            className="site-fade pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-site-accent/50 bg-site-surface/95 px-2.5 py-1 text-[11px] font-semibold text-site-accent-text shadow-lg backdrop-blur-md"
          >
            Đã sao chép
          </span>
        )}
      </div>
      <span role="status" className="sr-only">{copied ? "Đã sao chép liên kết" : ""}</span>
    </div>
  );
}
