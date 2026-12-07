import { notFound } from "next/navigation";
import { siteApi } from "@/lib/site-api";
import { Breadcrumb, PageHero } from "./ui";
import { DownloadBrowser } from "./download-browser";

/** PAGE-012 — /download[?category=] and /danh-muc-download/{slug} (same page with the tab preselected). */
export async function DownloadPage({ category, strict }: { category?: string; strict: boolean }) {
  const [categories, files] = await Promise.all([siteApi.downloadCategories(), siteApi.downloads()]);
  const known = category ? categories.some((c) => c.slug === category) : false;
  if (strict && category && !known) notFound();
  const visibleCategories = categories.filter((c) => c.itemCount > 0 || c.slug === category);

  return (
    <>
      <PageHero title="Download" subtitle="Tài liệu kỹ thuật, catalog và video hướng dẫn" />
      <Breadcrumb items={[{ label: "Download" }]} />
      <div className="site-container py-10">
        <DownloadBrowser categories={visibleCategories} files={files.items} initialCategory={known ? category : undefined} />
      </div>
    </>
  );
}
