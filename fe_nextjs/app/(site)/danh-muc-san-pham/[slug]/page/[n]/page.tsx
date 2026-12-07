import type { Metadata } from "next";
import { ProductListing } from "@/components/site/product-listing";
import { assertSlug, parsePageParam } from "@/lib/route-params";
import { siteApi } from "@/lib/site-api";

type Props = { params: Promise<{ slug: string; n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { n, slug: raw } = await params;
  const slug = assertSlug(raw);
  const category = (await siteApi.productCategories()).find((c) => c.slug === slug);
  return category ? { title: `${category.name} – Trang ${n}`, alternates: { canonical: `/danh-muc-san-pham/${slug}/page/${n}/` } } : {};
}

export default async function ProductCategoryPagedPage({ params }: Props) {
  const { n, slug: raw } = await params;
  const slug = assertSlug(raw);
  const page = parsePageParam(n, `/danh-muc-san-pham/${slug}/`);
  return <ProductListing categorySlug={slug} page={page} />;
}
