import { notFound } from "next/navigation";
import { siteApi } from "@/lib/site-api";
import { hiddenPostCategorySlugs, projectCategorySlugs } from "@/lib/site-config";
import { Breadcrumb, CategorySidebar, EmptyState, PageHero, Pagination, PostCard } from "./ui";

const PAGE_SIZE = 12;

/** PAGE-007 (project grid) / PAGE-008 (list + sidebar) — /category/{slug}[/page/n]. */
export async function PostListing({ categorySlug, page }: { categorySlug: string; page: number }) {
  const [categories, posts] = await Promise.all([
    siteApi.postCategories(),
    siteApi.posts({ category: categorySlug, page, pageSize: PAGE_SIZE }),
  ]);
  const category = categories.find((c) => c.slug === categorySlug);
  if (!category || hiddenPostCategorySlugs.includes(category.slug)) notFound();
  if (page > 1 && page > posts.totalPages) notFound();

  const base = `/category/${category.slug}/`;
  const isProjects = projectCategorySlugs.includes(category.slug);
  const empty = <EmptyState title="Chưa có bài viết trong danh mục này." />;

  return (
    <>
      <PageHero title={isProjects ? (category.slug === "du-an" ? "Dự án" : category.name) : category.name} />
      <Breadcrumb items={[{ label: category.name }]} />
      {isProjects ? (
        <div className="site-container py-10">
          {posts.items.length === 0 ? empty : (
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
              {posts.items.map((p) => <li key={p.id}><PostCard post={p} variant="project" /></li>)}
            </ul>
          )}
          <Pagination base={base} page={page} totalPages={posts.totalPages} />
        </div>
      ) : (
        <div className="site-container grid gap-10 py-10 lg:grid-cols-[257px_1fr]">
          <CategorySidebar
            title="Danh mục"
            categories={categories.filter((c) => !hiddenPostCategorySlugs.includes(c.slug))}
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
      )}
    </>
  );
}
