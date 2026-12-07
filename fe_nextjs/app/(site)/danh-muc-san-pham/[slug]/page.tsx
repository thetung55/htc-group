import type { Metadata } from "next";
import { ProductListing } from "@/components/site/product-listing";
import { assertSlug } from "@/lib/route-params";
import { siteApi } from "@/lib/site-api";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = assertSlug((await params).slug);
  const category = (await siteApi.productCategories()).find((c) => c.slug === slug);
  return category
    ? { title: category.name, description: category.description ?? undefined, alternates: { canonical: `/danh-muc-san-pham/${slug}/` } }
    : {};
}

export default async function ProductCategoryPage({ params }: Props) {
  const slug = assertSlug((await params).slug);
  return <ProductListing categorySlug={slug} page={1} />;
}
