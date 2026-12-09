import type { MetadataRoute } from "next";
import { siteApi } from "@/lib/site-api";
import { SITE_URL } from "@/lib/site-config";

// Built per request (data cached 60 s) so `next build` does not need the API.
export const revalidate = 0;

const PAGE_SIZE = 100;

async function allPages<T>(load: (page: number) => Promise<{ items: T[]; totalPages: number }>): Promise<T[]> {
  const first = await load(1);
  const rest = await Promise.all(Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) => load(i + 2)));
  return [first, ...rest].flatMap((r) => r.items);
}

/** SYS-002 / API-018 — every public URL that has content. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => `${SITE_URL}${path}`;
  const [projects, posts, postCategories] = await Promise.all([
    allPages((page) => siteApi.projects({ page, pageSize: PAGE_SIZE })),
    allPages((page) => siteApi.posts({ page, pageSize: PAGE_SIZE })),
    siteApi.postCategories(),
  ]);

  const fixed = ["/", "/ve-chung-toi/", "/du-an/", "/download/", "/lien-he/"].map((p) => ({ url: url(p) }));
  return [
    ...fixed,
    ...postCategories
      .filter((c) => c.itemCount > 0 && c.slug !== "uncategorized" && c.slug !== "du-an" && c.slug !== "du-an-thiet-ke")
      .map((c) => ({ url: url(`/category/${c.slug}/`) })),
    ...projects.map((p) => ({ url: url(`/du-an/${p.slug}/`), lastModified: p.updatedDate ?? p.publishedAt ?? undefined })),
    ...posts.map((p) => ({ url: url(`/${p.slug}/`), lastModified: p.publishedAt ?? undefined })),
  ];
}
