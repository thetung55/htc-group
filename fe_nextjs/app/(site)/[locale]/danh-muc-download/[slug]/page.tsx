import type { Metadata } from "next";
import { DownloadPage } from "@/components/site/download-page";
import { assertSlug } from "@/lib/route-params";
import { siteApi } from "@/lib/site-api";
import { buildLanguageAlternates, getDictionary, normalizeLocale } from "@/lib/i18n";

type Props = { params: Promise<{ locale?: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const locale = normalizeLocale(p.locale);
  const d = getDictionary(locale);
  const slug = assertSlug(p.slug);
  const category = (await siteApi.downloadCategories(locale)).find((c) => c.slug === slug);
  return category ? { title: `${category.name} – ${d.downloads.title}`, alternates: buildLanguageAlternates("/download/", locale) } : {};
}

/** PAGE-013 — kept for its URL (Q-025); shows the download page with this category selected. */
export default async function DownloadCategoryPage({ params }: Props) {
  const p = await params;
  const locale = normalizeLocale(p.locale);
  return <DownloadPage category={assertSlug(p.slug)} strict locale={locale} />;
}
