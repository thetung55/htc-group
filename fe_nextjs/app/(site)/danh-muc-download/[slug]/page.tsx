import type { Metadata } from "next";
import { DownloadPage } from "@/components/site/download-page";
import { assertSlug } from "@/lib/route-params";
import { siteApi } from "@/lib/site-api";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = assertSlug((await params).slug);
  const category = (await siteApi.downloadCategories()).find((c) => c.slug === slug);
  // Same content as /download/?category=… — point search engines at the main page.
  return category ? { title: `${category.name} – Download`, alternates: { canonical: "/download/" } } : {};
}

/** PAGE-013 — kept for its URL (Q-025); shows the download page with this category selected. */
export default async function DownloadCategoryPage({ params }: Props) {
  return <DownloadPage category={assertSlug((await params).slug)} strict />;
}
