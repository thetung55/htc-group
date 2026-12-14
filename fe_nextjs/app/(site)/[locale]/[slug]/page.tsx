import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { siteApi } from "@/lib/site-api";
import { assertSlug } from "@/lib/route-params";
import { isRemovedProductSegment } from "@/lib/public-product-guard";
import { SITE_URL } from "@/lib/site-config";
import { buildLanguageAlternates, getDictionary, localizedHref, normalizeLocale, type Locale } from "@/lib/i18n";
import { Breadcrumb, MediaImage, RichContent, postHref, projectHref } from "@/components/site/ui";
import { PostViewCounter } from "@/components/site/post-view-counter";

type Props = { params: Promise<{ locale?: string; slug: string }> };

const getPost = cache(async (raw: string, locale: Locale) => {
  const slug = assertSlug(raw);
  if (isRemovedProductSegment(slug)) return null;
  return siteApi.post(slug, locale);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const locale = normalizeLocale(p.locale);
  const post = await getPost(p.slug, locale);
  if (!post) return {};
  const description = post.seoDescription || post.excerpt?.replace(/\s*\[…\]$/, "").slice(0, 160) || undefined;
  return {
    title: post.seoTitle || post.title,
    description,
    alternates: buildLanguageAlternates(`/${post.slug}/`, locale),
    openGraph: {
      title: post.seoTitle || post.title,
      description,
      type: "article",
      publishedTime: post.publishedAt ?? undefined,
      images: post.coverUrl ? [post.coverUrl] : undefined,
    },
  };
}

/** PAGE-009/010/011/022 — post detail at the site root (/{slug}/ or /en/{slug}/). */
export default async function PostDetailPage({ params }: Props) {
  const p = await params;
  const locale = normalizeLocale(p.locale);
  const slug = assertSlug(p.slug);
  if (isRemovedProductSegment(slug)) notFound();

  const post = await getPost(p.slug, locale);
  if (!post) {
    const legacyProject = await siteApi.projectLegacyRedirect(slug);
    if (legacyProject) permanentRedirect(projectHref(legacyProject.slug, locale));
    notFound();
  }

  const d = getDictionary(locale);
  const category = post.categories[0];
  const crumbs = [
    { label: d.posts.news, href: localizedHref("/category/tin-tuc/", locale) },
    ...(category && category.slug !== "tin-tuc" ? [{ label: category.name, href: localizedHref(`/category/${category.slug}/`, locale) }] : []),
    { label: post.title },
  ];

  return (
    <>
      <Breadcrumb items={crumbs} locale={locale} />
      <article className="site-container max-w-[900px] py-10">
        <h1 className="text-[26px] font-bold leading-tight text-site-accent md:text-[32px]">{post.title}</h1>
        <div className="mt-3">
          <PostViewCounter key={post.slug} slug={post.slug} initial={post.viewCount} locale={locale} />
        </div>

        {post.contentHtml ? (
          <RichContent html={post.contentHtml} className="mt-8" />
        ) : (
          <>
            {post.coverUrl && <MediaImage src={post.coverUrl} alt={post.title} className="mt-8 w-full rounded-lg" eager />}
            <p className="mt-8 text-site-muted">{d.posts.updating}</p>
          </>
        )}

        {(post.previous || post.next) && (
          <nav aria-label={d.posts.adjacentAria} className="mt-12 grid gap-4 border-t border-site-line pt-6 sm:grid-cols-2">
            {post.previous ? (
              <Link href={postHref(post.previous.slug, locale)} className="min-w-0 break-words rounded-lg border border-site-line bg-site-surface p-4 hover:border-site-accent hover:text-site-accent">
                <span className="block text-xs uppercase text-site-muted">{d.posts.prevPost}</span>
                <span className="mt-1 block font-medium text-site-text">{post.previous.title}</span>
              </Link>
            ) : <span className="hidden sm:block" />}
            {post.next && (
              <Link href={postHref(post.next.slug, locale)} className="min-w-0 break-words rounded-lg border border-site-line bg-site-surface p-4 hover:border-site-accent hover:text-site-accent sm:text-right">
                <span className="block text-xs uppercase text-site-muted">{d.posts.nextPost}</span>
                <span className="mt-1 block font-medium text-site-text">{post.next.title}</span>
              </Link>
            )}
          </nav>
        )}
      </article>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.title,
            inLanguage: locale,
            datePublished: post.publishedAt ?? undefined,
            image: post.coverUrl ? [new URL(post.coverUrl, SITE_URL).toString()] : undefined,
            mainEntityOfPage: `${SITE_URL}${postHref(post.slug, locale)}`,
          }).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
