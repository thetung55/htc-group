import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { PostListing } from "@/components/site/post-listing";
import { assertSlug, parsePageParam } from "@/lib/route-params";
import { siteApi } from "@/lib/site-api";
import { buildLanguageAlternates, getDictionary, localizedHref, normalizeLocale } from "@/lib/i18n";

type Props = { params: Promise<{ locale?: string; slug: string; n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale, slug: raw, n } = await params;
  const locale = normalizeLocale(rawLocale);
  const d = getDictionary(locale);
  const slug = assertSlug(raw);
  const pageWord = locale === "en" ? "Page" : "Trang";
  if (slug === "du-an") return { title: `${d.projects.legacyProjectTitle} – ${pageWord} ${n}`, alternates: buildLanguageAlternates(`/category/du-an/page/${n}/`, locale) };
  if (slug === "du-an-thiet-ke") return { title: d.projects.title, alternates: buildLanguageAlternates("/du-an/", locale) };
  const category = (await siteApi.postCategories(locale)).find((c) => c.slug === slug);
  return category ? { title: `${category.name} – ${pageWord} ${n}`, alternates: buildLanguageAlternates(`/category/${slug}/page/${n}/`, locale) } : {};
}

export default async function PostCategoryPagedPage({ params }: Props) {
  const { locale: rawLocale, slug: raw, n } = await params;
  const locale = normalizeLocale(rawLocale);
  const slug = assertSlug(raw);
  if (slug === "du-an-thiet-ke") permanentRedirect(localizedHref("/du-an/", locale));
  return <PostListing categorySlug={slug} page={parsePageParam(n, localizedHref(`/category/${slug}/`, locale))} locale={locale} />;
}
