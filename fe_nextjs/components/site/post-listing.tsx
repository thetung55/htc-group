import { notFound } from "next/navigation";
import { siteApi } from "@/lib/site-api";
import { hiddenPostCategorySlugs } from "@/lib/site-config";
import { getDictionary, localizedHref, type Locale } from "@/lib/i18n";
import type { ProjectKind } from "@/types/content";
import { ButtonLink, CategorySidebar, EmptyState, PageHeader, Pagination, PostCard, ProjectCard } from "./ui";

const PAGE_SIZE = 12;

/** PAGE-007 (legacy project/design group) / PAGE-008 (editorial list + sidebar) — /category/{slug}[/page/n]. */
export async function PostListing({ categorySlug, page, locale = "vi" }: { categorySlug: string; page: number; locale?: Locale }) {
  const d = getDictionary(locale);
  const legacyProjectCategories: Record<string, { kind: ProjectKind; title: string; breadcrumb: string }> = {
    "du-an": { kind: "Project", title: d.projects.legacyProjectTitle, breadcrumb: d.projects.kindProject },
    "du-an-thiet-ke": { kind: "Design", title: d.projects.legacyDesignTitle, breadcrumb: d.projects.kindDesign },
  };

  const legacyProject = legacyProjectCategories[categorySlug];
  if (legacyProject) {
    const projects = await siteApi.projects({ kind: legacyProject.kind, page, pageSize: PAGE_SIZE, locale });
    if (page > 1 && page > projects.totalPages) notFound();
    const base = localizedHref(`/category/${categorySlug}/`, locale);
    const projectsHref = localizedHref("/du-an/", locale);
    return (
      <>
        <PageHeader title={legacyProject.title} items={[{ label: d.projects.title, href: projectsHref }, { label: legacyProject.breadcrumb }]} locale={locale} />
        <div className="site-container pb-10 pt-4 sm:pt-6">
          <div className="mb-6 flex justify-end">
            <ButtonLink href={projectsHref} variant="light">{d.projects.filterCta}</ButtonLink>
          </div>
          {projects.items.length === 0 ? (
            <EmptyState title={d.projects.emptyLegacy} />
          ) : (
            <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
              {projects.items.map((p) => <li key={p.id}><ProjectCard project={p} locale={locale} /></li>)}
            </ul>
          )}
          <Pagination base={base} page={page} totalPages={projects.totalPages} locale={locale} />
        </div>
      </>
    );
  }

  const [categories, posts] = await Promise.all([
    siteApi.postCategories(locale),
    siteApi.posts({ category: categorySlug, page, pageSize: PAGE_SIZE, locale }),
  ]);
  const category = categories.find((c) => c.slug === categorySlug);
  if (!category || hiddenPostCategorySlugs.includes(category.slug)) notFound();
  if (page > 1 && page > posts.totalPages) notFound();

  const base = localizedHref(`/category/${category.slug}/`, locale);
  const empty = <EmptyState title={d.posts.emptyCategory} />;

  return (
    <>
      <PageHeader title={category.name} locale={locale} />
      <div className="site-container grid gap-10 pb-10 pt-6 sm:pt-8 lg:grid-cols-[257px_1fr]">
        <CategorySidebar
          title={d.posts.categoriesTitle}
          categories={categories.filter((c) => !hiddenPostCategorySlugs.includes(c.slug) && !(c.slug in legacyProjectCategories))}
          activeSlug={category.slug}
          hrefFor={(slug) => localizedHref(`/category/${slug}/`, locale)}
          locale={locale}
        />
        <div>
          {posts.items.length === 0 ? empty : (
            <ul className="space-y-4">
              {posts.items.map((p) => <li key={p.id}><PostCard post={p} variant="list" locale={locale} /></li>)}
            </ul>
          )}
          <Pagination base={base} page={page} totalPages={posts.totalPages} locale={locale} />
        </div>
      </div>
    </>
  );
}
