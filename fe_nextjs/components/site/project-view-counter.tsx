"use client";

import { useEffect, useRef, useState } from "react";
import { postPublic } from "@/lib/site-client";
import { getDictionary, type Locale } from "@/lib/i18n";

export function ProjectViewCounter({ slug, initial, locale = "vi" }: { slug: string; initial: number; locale?: Locale }) {
  const [count, setCount] = useState(initial);
  const sent = useRef(false);
  const d = getDictionary(locale);
  const numLocale = locale === "en" ? "en-US" : "vi-VN";

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    postPublic<{ viewCount: number }>(`/projects/${encodeURIComponent(slug)}/views`).then((r) => {
      if (r.success && typeof r.data?.viewCount === "number") setCount(r.data.viewCount);
    });
  }, [slug]);

  return <p className="text-sm text-site-muted">{d.projects.views(count.toLocaleString(numLocale))}</p>;
}
