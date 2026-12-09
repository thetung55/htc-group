import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { siteApi } from "@/lib/site-api";
import { buildProjectListUrl, formatAreaRange, resolveProjectFilterParams } from "@/lib/project-filter-url";
import { buildLanguageAlternates, getDictionary, localizedHref, normalizeLocale } from "@/lib/i18n";
import { Breadcrumb, ButtonLink, EmptyState, PageHero, ProjectCard } from "@/components/site/ui";

const PAGE_SIZE = 12;

type Props = {
  params?: Promise<{ locale?: string }>;
  searchParams: Promise<{ type?: string | string[]; range?: string | string[]; page?: string | string[] }>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const locale = normalizeLocale((await params)?.locale);
  const d = getDictionary(locale);
  const [sp, filters] = await Promise.all([searchParams, siteApi.projectFilters(locale)]);
  const resolved = resolveProjectFilterParams(sp, filters, "/du-an/");
  const titleParts: string[] = [d.projects.title];
  if (resolved.selectedType) titleParts.unshift(resolved.selectedType.name);
  if (resolved.selectedRange) {
    titleParts.push(formatAreaRange(resolved.selectedRange.minSqm, resolved.selectedRange.maxSqm, locale));
  }
  return {
    title: titleParts.join(" – "),
    alternates: buildLanguageAlternates(resolved.canonicalUrl, locale),
  };
}

export default async function ProjectsListingPage({ params, searchParams }: Props) {
  const locale = normalizeLocale((await params)?.locale);
  const d = getDictionary(locale);
  const basePath = localizedHref("/du-an/", locale);

  const [sp, filters] = await Promise.all([searchParams, siteApi.projectFilters(locale)]);
  const resolved = resolveProjectFilterParams(sp, filters, basePath);

  if (resolved.needsRedirect) {
    redirect(resolved.canonicalUrl);
  }

  const projects = await siteApi.projects({
    type: resolved.type,
    range: resolved.range,
    page: resolved.page,
    pageSize: PAGE_SIZE,
    locale,
  });

  if (resolved.page > 1 && projects.totalPages > 0 && resolved.page > projects.totalPages) {
    redirect(buildProjectListUrl({ type: resolved.type, range: resolved.range, page: 1 }, basePath));
  }

  const activeRanges = resolved.selectedType?.areaRanges ?? [];
  const crumbs = [
    ...(resolved.selectedType
      ? [{ label: d.projects.title, href: basePath }, { label: resolved.selectedType.name }]
      : [{ label: d.projects.title }]),
  ];

  const pillClass = (active: boolean) =>
    `inline-flex items-center rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
      active
        ? "border-site-accent bg-site-accent text-site-ink"
        : "border-site-line bg-site-surface text-site-text hover:border-site-accent hover:text-site-accent"
    }`;

  const pageNumbers = Array.from({ length: projects.totalPages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === projects.totalPages || Math.abs(n - resolved.page) <= 2,
  );

  return (
    <>
      <PageHero
        title={resolved.selectedType ? d.projects.titleWithType(resolved.selectedType.name) : d.projects.title}
        subtitle={
          resolved.selectedRange
            ? d.projects.areaSubtitle(formatAreaRange(resolved.selectedRange.minSqm, resolved.selectedRange.maxSqm, locale))
            : undefined
        }
      />
      <Breadcrumb items={crumbs} locale={locale} />

      <div className="site-container py-10">
        {filters.length > 0 && (
          <div className="mb-8 space-y-4 rounded-lg border border-site-line bg-site-surface/50 p-5">
            <div>
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-site-muted">{d.projects.typeLabel}</p>
              <nav aria-label={d.projects.typeFilterAria} className="flex flex-wrap gap-2">
                <Link
                  href={buildProjectListUrl({}, basePath)}
                  aria-current={!resolved.type ? "page" : undefined}
                  className={pillClass(!resolved.type)}
                >
                  {d.projects.allTypes}
                </Link>
                {filters.map((t) => (
                  <Link
                    key={t.id}
                    href={buildProjectListUrl({ type: t.slug }, basePath)}
                    aria-current={resolved.type === t.slug ? "page" : undefined}
                    className={pillClass(resolved.type === t.slug)}
                  >
                    {t.name}
                  </Link>
                ))}
              </nav>
            </div>

            {resolved.selectedType && activeRanges.length > 0 && (
              <div className="border-t border-site-line pt-4">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-site-muted">{d.projects.areaRangeLabel}</p>
                <nav aria-label={d.projects.areaFilterAria} className="flex flex-wrap gap-2">
                  <Link
                    href={buildProjectListUrl({ type: resolved.selectedType.slug }, basePath)}
                    aria-current={!resolved.range ? "page" : undefined}
                    className={pillClass(!resolved.range)}
                  >
                    {d.projects.allAreas}
                  </Link>
                  {activeRanges.map((r) => (
                    <Link
                      key={r.id}
                      href={buildProjectListUrl({ type: resolved.selectedType!.slug, range: r.id }, basePath)}
                      aria-current={resolved.range === r.id ? "page" : undefined}
                      className={pillClass(resolved.range === r.id)}
                    >
                      {formatAreaRange(r.minSqm, r.maxSqm, locale)}
                    </Link>
                  ))}
                </nav>
              </div>
            )}
          </div>
        )}

        {projects.items.length === 0 ? (
          <EmptyState title={d.projects.emptyFiltered}>
            {(resolved.type || resolved.range) && (
              <ButtonLink href={basePath}>{d.projects.viewAllProjects}</ButtonLink>
            )}
          </EmptyState>
        ) : (
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {projects.items.map((p) => (
              <li key={p.id}><ProjectCard project={p} locale={locale} /></li>
            ))}
          </ul>
        )}

        {projects.totalPages > 1 && (
          <nav aria-label={d.pagination.aria} className="mt-10 flex flex-wrap items-center justify-center gap-2">
            {resolved.page > 1 && (
              <Link
                href={buildProjectListUrl({ type: resolved.type, range: resolved.range, page: resolved.page - 1 }, basePath)}
                className="flex min-w-10 items-center justify-center rounded bg-site-accent px-3 py-2 text-sm text-site-ink"
              >
                {d.pagination.prev}
              </Link>
            )}
            {pageNumbers.map((n, i) => (
              <span key={n} className="flex items-center gap-2">
                {i > 0 && n - pageNumbers[i - 1] > 1 && <span className="text-site-muted">…</span>}
                {n === resolved.page ? (
                  <span aria-current="page" className="flex min-w-10 items-center justify-center rounded bg-red-600 px-3 py-2 text-sm text-white">
                    {n}
                  </span>
                ) : (
                  <Link
                    href={buildProjectListUrl({ type: resolved.type, range: resolved.range, page: n }, basePath)}
                    className="flex min-w-10 items-center justify-center rounded bg-site-accent px-3 py-2 text-sm text-site-ink hover:bg-site-accent2"
                  >
                    {n}
                  </Link>
                )}
              </span>
            ))}
            {resolved.page < projects.totalPages && (
              <Link
                href={buildProjectListUrl({ type: resolved.type, range: resolved.range, page: resolved.page + 1 }, basePath)}
                className="flex min-w-10 items-center justify-center rounded bg-site-accent px-3 py-2 text-sm text-site-ink"
              >
                {d.pagination.next}
              </Link>
            )}
          </nav>
        )}
      </div>
    </>
  );
}
