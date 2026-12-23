"use client";

import Link from "next/link";
import { P, useCan } from "@/lib/permissions";

const sections = [
  { key: "posts", label: "Danh sách bài viết", href: "/admin/posts/", permission: P.posts.list },
  { key: "facebook", label: "Bài từ Facebook", href: "/admin/facebook-posts/", permission: P.facebookImports.list },
] as const;

export function PostNavigation({ active }: { active: typeof sections[number]["key"] }) {
  const can = useCan();
  const visible = sections.filter((section) => can(section.permission));

  return (
    <nav aria-label="Tính năng bài viết" className="mb-5 flex flex-wrap gap-2 border-b border-rim pb-3">
      {visible.map((section) => (
        <Link key={section.key} href={section.href} aria-current={active === section.key ? "page" : undefined}
          className={`rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${active === section.key
            ? "bg-gold/12 text-gold ring-1 ring-gold/30"
            : "text-mist hover:bg-surface-hi hover:text-chalk"}`}>
          {section.label}
        </Link>
      ))}
    </nav>
  );
}
