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
  const btn = "flex h-9 w-9 items-center justify-center rounded-full border border-site-line bg-site-surface text-site-text hover:bg-site-accent hover:text-site-ink";

  return (
    <div className="flex items-center gap-2">
      <span className="mr-1 text-sm text-site-muted">Chia sẻ:</span>
      {links.map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={l.label} title={l.label} className={btn}>
          {l.icon}
        </a>
      ))}
      <button
        type="button"
        aria-label="Sao chép liên kết"
        title={copied ? "Đã sao chép" : "Sao chép liên kết"}
        className={btn}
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
      <span role="status" className="sr-only">{copied ? "Đã sao chép liên kết" : ""}</span>
    </div>
  );
}
