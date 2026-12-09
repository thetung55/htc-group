import { notFound } from "next/navigation";
import { siteApi } from "@/lib/site-api";
import { getDictionary, type Locale } from "@/lib/i18n";
import { Breadcrumb, PageHero } from "./ui";
import { DownloadBrowser } from "./download-browser";

/** PAGE-012 — /download[?category=] and /danh-muc-download/{slug} (same page with the tab preselected). */
export async function DownloadPage({ category, strict, locale = "vi" }: { category?: string; strict: boolean; locale?: Locale }) {
  const [categories, files] = await Promise.all([
    siteApi.downloadCategories(locale),
    siteApi.downloads(undefined, locale),
  ]);
  const known = category ? categories.some((c) => c.slug === category) : false;
  if (strict && category && !known) notFound();
  const visibleCategories = categories.filter((c) => c.itemCount > 0 || c.slug === category);
  const d = getDictionary(locale);

  return (
    <>
      <PageHero title={d.downloads.title} subtitle={d.downloads.subtitle} />
      <Breadcrumb items={[{ label: d.downloads.title }]} locale={locale} />
      <div className="site-container py-10">
        <DownloadBrowser categories={visibleCategories} files={files.items} initialCategory={known ? category : undefined} locale={locale} />
      </div>
    </>
  );
}
