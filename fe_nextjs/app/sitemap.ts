import type { MetadataRoute } from "next";
import { siteApi } from "@/lib/site-api";
import { SITE_URL } from "@/lib/site-config";
import { localizedHref, SUPPORTED_LOCALES } from "@/lib/i18n";

// Built per request (data cached 60 s) so `next build` does not need the API.
export const revalidate = 0;

const PAGE_SIZE = 100;

async function allPages<T>(load: (page: number) => Promise<{ items: T[]; totalPages: number }>): Promise<T[]> {
  const first = await load(1);
  const rest = await Promise.all(Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) => load(i + 2)));
  return [first, ...rest].flatMap((r) => r.items);
}

/** SYS-002 / API-018 — every public URL in both Vietnamese and English (never products). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => `${SITE_URL}${path}`;
  const bilingual = (path: string, lastModified?: string | Date): MetadataRoute.Sitemap => {
    const alternates = {
      languages: {
        vi: url(localizedHref(path, "vi")),
        en: url(localizedHref(path, "en")),
        "x-default": url(localizedHref(path, "vi")),
      },
    };
    return SUPPORTED_LOCALES.map((locale) => ({
      url: url(localizedHref(path, locale)),
      lastModified,
      alternates,
    }));
  };

  const [projects, posts, postCategories] = await Promise.all([
    allPages((page) => siteApi.projects({ page, pageSize: PAGE_SIZE })),
    allPages((page) => siteApi.posts({ page, pageSize: PAGE_SIZE })),
    siteApi.postCategories(),
  ]);

  const fixedPaths = ["/", "/ve-chung-toi/", "/du-an/", "/download/", "/lien-he/"];
  const categoryPaths = postCategories
    .filter((c) => c.itemCount > 0 && c.slug !== "uncategorized" && c.slug !== "du-an" && c.slug !== "du-an-thiet-ke")
    .map((c) => `/category/${c.slug}/`);

  return [
    ...fixedPaths.flatMap((p) => bilingual(p)),
    ...categoryPaths.flatMap((p) => bilingual(p)),
    ...projects.flatMap((p) => bilingual(`/du-an/${p.slug}/`, p.updatedDate ?? p.publishedAt ?? undefined)),
    ...posts.flatMap((p) => bilingual(`/${p.slug}/`, p.publishedAt ?? undefined)),
  ];
}
