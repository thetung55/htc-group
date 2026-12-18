import { notFound } from "next/navigation";
import { siteApi } from "@/lib/site-api";
import { getDictionary, type Locale } from "@/lib/i18n";
import { PageHeader } from "./ui";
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
      <PageHeader title={d.downloads.title} subtitle={d.downloads.subtitle} locale={locale} />
      <div className="site-container pb-10 pt-6 sm:pt-8">
        <DownloadBrowser categories={visibleCategories} files={files.items} initialCategory={known ? category : undefined} locale={locale} />
      </div>
    </>
  );
}
