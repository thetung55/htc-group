import { notFound } from "next/navigation";
import { siteApi } from "@/lib/site-api";
import { hiddenPostCategorySlugs } from "@/lib/site-config";
import type { ProjectKind } from "@/types/content";
import { Breadcrumb, ButtonLink, CategorySidebar, EmptyState, PageHero, Pagination, PostCard, ProjectCard } from "./ui";

const PAGE_SIZE = 12;

const LEGACY_PROJECT_CATEGORIES: Record<string, { kind: ProjectKind; title: string; breadcrumb: string }> = {
  "du-an": { kind: "Project", title: "Dự án thi công", breadcrumb: "Thi công" },
  "du-an-thiet-ke": { kind: "Design", title: "Dự án thiết kế", breadcrumb: "Thiết kế" },
};

/** PAGE-007 (legacy project/design group) / PAGE-008 (editorial list + sidebar) — /category/{slug}[/page/n]. */
export async function PostListing({ categorySlug, page }: { categorySlug: string; page: number }) {
  const legacyProject = LEGACY_PROJECT_CATEGORIES[categorySlug];
  if (legacyProject) {
    const projects = await siteApi.projects({ kind: legacyProject.kind, page, pageSize: PAGE_SIZE });
    if (page > 1 && page > projects.totalPages) notFound();
    const base = `/category/${categorySlug}/`;
    return (
      <>
        <PageHero title={legacyProject.title} />
        <Breadcrumb items={[{ label: "Dự án", href: "/du-an/" }, { label: legacyProject.breadcrumb }]} />
        <div className="site-container py-10">
          <div className="mb-6 flex justify-end">
            <ButtonLink href="/du-an/" variant="light">Lọc dự án theo loại &amp; diện tích</ButtonLink>
          </div>
          {projects.items.length === 0 ? (
            <EmptyState title="Chưa có dự án trong mục này." />
          ) : (
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {projects.items.map((p) => <li key={p.id}><ProjectCard project={p} /></li>)}
            </ul>
          )}
          <Pagination base={base} page={page} totalPages={projects.totalPages} />
        </div>
      </>
    );
  }

  const [categories, posts] = await Promise.all([
    siteApi.postCategories(),
    siteApi.posts({ category: categorySlug, page, pageSize: PAGE_SIZE }),
  ]);
  const category = categories.find((c) => c.slug === categorySlug);
  if (!category || hiddenPostCategorySlugs.includes(category.slug)) notFound();
  if (page > 1 && page > posts.totalPages) notFound();

  const base = `/category/${category.slug}/`;
  const empty = <EmptyState title="Chưa có bài viết trong danh mục này." />;

  return (
    <>
      <PageHero title={category.name} />
      <Breadcrumb items={[{ label: category.name }]} />
      <div className="site-container grid gap-10 py-10 lg:grid-cols-[257px_1fr]">
        <CategorySidebar
          title="Danh mục"
          categories={categories.filter((c) => !hiddenPostCategorySlugs.includes(c.slug) && !(c.slug in LEGACY_PROJECT_CATEGORIES))}
          activeSlug={category.slug}
          hrefFor={(slug) => `/category/${slug}/`}
        />
        <div>
          {posts.items.length === 0 ? empty : (
            <ul className="space-y-4">
              {posts.items.map((p) => <li key={p.id}><PostCard post={p} variant="list" /></li>)}
            </ul>
          )}
          <Pagination base={base} page={page} totalPages={posts.totalPages} />
        </div>
      </div>
    </>
  );
}
