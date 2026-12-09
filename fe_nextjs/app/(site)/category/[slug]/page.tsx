import type { Metadata } from "next";
import { PostListing } from "@/components/site/post-listing";
import { assertSlug } from "@/lib/route-params";
import { siteApi } from "@/lib/site-api";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = assertSlug((await params).slug);
  if (slug === "du-an") return { title: "Dự án thi công", alternates: { canonical: "/category/du-an/" } };
  if (slug === "du-an-thiet-ke") return { title: "Dự án thiết kế", alternates: { canonical: "/category/du-an-thiet-ke/" } };
  const category = (await siteApi.postCategories()).find((c) => c.slug === slug);
  return category ? { title: category.name, alternates: { canonical: `/category/${slug}/` } } : {};
}

export default async function PostCategoryPage({ params }: Props) {
  return <PostListing categorySlug={assertSlug((await params).slug)} page={1} />;
}
