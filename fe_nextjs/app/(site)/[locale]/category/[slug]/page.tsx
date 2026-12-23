import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { PostListing } from "@/components/site/post-listing";
import { assertSlug } from "@/lib/route-params";
import { siteApi } from "@/lib/site-api";
import { buildLanguageAlternates, getDictionary, localizedHref, normalizeLocale } from "@/lib/i18n";

type Props = { params: Promise<{ locale?: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const locale = normalizeLocale(p.locale);
  const d = getDictionary(locale);
  const slug = assertSlug(p.slug);
  if (slug === "du-an") return { title: d.projects.legacyProjectTitle, alternates: buildLanguageAlternates("/category/du-an/", locale) };
  if (slug === "du-an-thiet-ke") return { title: d.projects.title, alternates: buildLanguageAlternates("/du-an/", locale) };
  const category = (await siteApi.postCategories(locale)).find((c) => c.slug === slug);
  return category ? { title: category.name, alternates: buildLanguageAlternates(`/category/${slug}/`, locale) } : {};
}

export default async function PostCategoryPage({ params }: Props) {
  const p = await params;
  const locale = normalizeLocale(p.locale);
  const slug = assertSlug(p.slug);
  if (slug === "du-an-thiet-ke") permanentRedirect(localizedHref("/du-an/", locale));
  return <PostListing categorySlug={slug} page={1} locale={locale} />;
}
