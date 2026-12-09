import type { Metadata } from "next";
import { PostListing } from "@/components/site/post-listing";
import { assertSlug, parsePageParam } from "@/lib/route-params";
import { siteApi } from "@/lib/site-api";

type Props = { params: Promise<{ slug: string; n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug: raw, n } = await params;
  const slug = assertSlug(raw);
  if (slug === "du-an") return { title: `Dự án thi công – Trang ${n}`, alternates: { canonical: `/category/du-an/page/${n}/` } };
  if (slug === "du-an-thiet-ke") return { title: `Dự án thiết kế – Trang ${n}`, alternates: { canonical: `/category/du-an-thiet-ke/page/${n}/` } };
  const category = (await siteApi.postCategories()).find((c) => c.slug === slug);
  return category ? { title: `${category.name} – Trang ${n}`, alternates: { canonical: `/category/${slug}/page/${n}/` } } : {};
}

export default async function PostCategoryPagedPage({ params }: Props) {
  const { slug: raw, n } = await params;
  const slug = assertSlug(raw);
  return <PostListing categorySlug={slug} page={parsePageParam(n, `/category/${slug}/`)} />;
}
