"use client";

import { useEffect, useRef, useState } from "react";
import { postPublic } from "@/lib/site-client";
import { getDictionary, type Locale } from "@/lib/i18n";

/** "Lượt xem: N" / "Views: N" — registers the view once per page load (the API de-duplicates per visitor for 30 minutes). */
export function PostViewCounter({ slug, initial, locale = "vi" }: { slug: string; initial: number; locale?: Locale }) {
  const [count, setCount] = useState(initial);
  const sent = useRef(false);
  const d = getDictionary(locale);
  const numLocale = locale === "en" ? "en-US" : "vi-VN";

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    postPublic<{ viewCount: number }>(`/posts/${encodeURIComponent(slug)}/views`).then((r) => {
      if (r.success && typeof r.data?.viewCount === "number") setCount(r.data.viewCount);
    });
  }, [slug]);

  return <p className="text-sm text-site-muted">{d.posts.views(count.toLocaleString(numLocale))}</p>;
}
