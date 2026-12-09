import type { Metadata } from "next";
import { DownloadPage } from "@/components/site/download-page";
import { buildLanguageAlternates, getDictionary, normalizeLocale } from "@/lib/i18n";

type Props = {
  params?: Promise<{ locale?: string }>;
  searchParams: Promise<{ category?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = normalizeLocale((await params)?.locale);
  const d = getDictionary(locale);
  return {
    title: d.downloads.title,
    alternates: buildLanguageAlternates("/download/", locale),
  };
}

export default async function Download({ params, searchParams }: Props) {
  const locale = normalizeLocale((await params)?.locale);
  const c = (await searchParams).category;
  return <DownloadPage category={Array.isArray(c) ? c[0] : c} strict={false} locale={locale} />;
}
