"use client";

import { useEffect, useRef, useState } from "react";
import { postPublic } from "@/lib/site-client";

export function ProjectViewCounter({ slug, initial }: { slug: string; initial: number }) {
  const [count, setCount] = useState(initial);
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    postPublic<{ viewCount: number }>(`/projects/${encodeURIComponent(slug)}/views`).then((r) => {
      if (r.success && typeof r.data?.viewCount === "number") setCount(r.data.viewCount);
    });
  }, [slug]);

  return <p className="text-sm text-site-muted">Lượt xem: {count.toLocaleString("vi-VN")}</p>;
}
