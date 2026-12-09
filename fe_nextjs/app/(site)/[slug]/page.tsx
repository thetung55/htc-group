import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { siteApi } from "@/lib/site-api";
import { assertSlug } from "@/lib/route-params";
import { isRemovedProductSegment } from "@/lib/public-product-guard";
import { SITE_URL } from "@/lib/site-config";
import { Breadcrumb, MediaImage, RichContent, postHref } from "@/components/site/ui";
import { PostViewCounter } from "@/components/site/post-view-counter";

type Props = { params: Promise<{ slug: string }> };

const getPost = cache(async (raw: string) => {
  const slug = assertSlug(raw);
  if (isRemovedProductSegment(slug)) return null;
  return siteApi.post(slug);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return {};
  const description = post.seoDescription || post.excerpt?.replace(/\s*\[…\]$/, "").slice(0, 160) || undefined;
  return {
    title: post.seoTitle || post.title,
    description,
    alternates: { canonical: postHref(post.slug) },
    openGraph: {
      title: post.seoTitle || post.title,
      description,
      type: "article",
      publishedTime: post.publishedAt ?? undefined,
      images: post.coverUrl ? [post.coverUrl] : undefined,
    },
  };
}

/** PAGE-009/010/011/022 — post detail at the site root (/{slug}/), as on the original site. */
export default async function PostDetailPage({ params }: Props) {
  const rawSlug = (await params).slug;
  const slug = assertSlug(rawSlug);
  if (isRemovedProductSegment(slug)) notFound();

  const post = await getPost(rawSlug);
  if (!post) {
    const legacyProject = await siteApi.projectLegacyRedirect(slug);
    if (legacyProject) permanentRedirect(`/du-an/${legacyProject.slug}/`);
    notFound();
  }

  const category = post.categories[0];
  const crumbs = [
    { label: "Tin tức", href: "/category/tin-tuc/" },
    ...(category && category.slug !== "tin-tuc" ? [{ label: category.name, href: `/category/${category.slug}/` }] : []),
    { label: post.title },
  ];

  return (
    <>
      <Breadcrumb items={crumbs} />
      <article className="site-container max-w-[900px] py-10">
        <h1 className="text-[26px] font-bold leading-tight text-site-accent md:text-[32px]">{post.title}</h1>
        <div className="mt-3">
          <PostViewCounter slug={post.slug} initial={post.viewCount} />
        </div>

        {post.contentHtml ? (
          <RichContent html={post.contentHtml} className="mt-8" />
        ) : (
          <>
            {post.coverUrl && <MediaImage src={post.coverUrl} alt={post.title} className="mt-8 w-full rounded-lg" eager />}
            <p className="mt-8 text-site-muted">Nội dung đang được cập nhật.</p>
          </>
        )}

        {(post.previous || post.next) && (
          <nav aria-label="Bài viết liền kề" className="mt-12 grid gap-4 border-t border-site-line pt-6 sm:grid-cols-2">
            {post.previous ? (
              <Link href={postHref(post.previous.slug)} className="rounded-lg border border-site-line bg-site-surface p-4 hover:border-site-accent hover:text-site-accent">
                <span className="block text-xs uppercase text-site-muted">← Bài trước</span>
                <span className="mt-1 block font-medium text-site-text">{post.previous.title}</span>
              </Link>
            ) : <span />}
            {post.next && (
              <Link href={postHref(post.next.slug)} className="rounded-lg border border-site-line bg-site-surface p-4 text-right hover:border-site-accent hover:text-site-accent">
                <span className="block text-xs uppercase text-site-muted">Bài tiếp →</span>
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
            datePublished: post.publishedAt ?? undefined,
            image: post.coverUrl ? [new URL(post.coverUrl, SITE_URL).toString()] : undefined,
            mainEntityOfPage: `${SITE_URL}${postHref(post.slug)}`,
          }).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
