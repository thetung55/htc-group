import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { siteApi } from "@/lib/site-api";
import { buildProjectListUrl, formatAreaRange, resolveProjectFilterParams } from "@/lib/project-filter-url";
import { Breadcrumb, ButtonLink, EmptyState, PageHero, ProjectCard } from "@/components/site/ui";

const PAGE_SIZE = 12;

type Props = {
  searchParams: Promise<{ type?: string | string[]; range?: string | string[]; page?: string | string[] }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [sp, filters] = await Promise.all([searchParams, siteApi.projectFilters()]);
  const resolved = resolveProjectFilterParams(sp, filters);
  const titleParts = ["Dự án"];
  if (resolved.selectedType) titleParts.unshift(resolved.selectedType.name);
  if (resolved.selectedRange) {
    titleParts.push(formatAreaRange(resolved.selectedRange.minSqm, resolved.selectedRange.maxSqm));
  }
  return {
    title: titleParts.join(" – "),
    alternates: { canonical: resolved.canonicalUrl },
  };
}

export default async function ProjectsListingPage({ searchParams }: Props) {
  const [sp, filters] = await Promise.all([searchParams, siteApi.projectFilters()]);
  const resolved = resolveProjectFilterParams(sp, filters);

  if (resolved.needsRedirect) {
    redirect(resolved.canonicalUrl);
  }

  const projects = await siteApi.projects({
    type: resolved.type,
    range: resolved.range,
    page: resolved.page,
    pageSize: PAGE_SIZE,
  });

  if (resolved.page > 1 && projects.totalPages > 0 && resolved.page > projects.totalPages) {
    redirect(buildProjectListUrl({ type: resolved.type, range: resolved.range, page: 1 }));
  }

  const activeRanges = resolved.selectedType?.areaRanges ?? [];
  const crumbs = [
    ...(resolved.selectedType
      ? [{ label: "Dự án", href: "/du-an/" }, { label: resolved.selectedType.name }]
      : [{ label: "Dự án" }]),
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
        title={resolved.selectedType ? `Dự án ${resolved.selectedType.name}` : "Dự án"}
        subtitle={
          resolved.selectedRange
            ? `Diện tích ${formatAreaRange(resolved.selectedRange.minSqm, resolved.selectedRange.maxSqm)}`
            : undefined
        }
      />
      <Breadcrumb items={crumbs} />

      <div className="site-container py-10">
        {filters.length > 0 && (
          <div className="mb-8 space-y-4 rounded-lg border border-site-line bg-site-surface/50 p-5">
            <div>
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-site-muted">Loại dự án</p>
              <nav aria-label="Lọc theo loại dự án" className="flex flex-wrap gap-2">
                <Link
                  href={buildProjectListUrl({})}
                  aria-current={!resolved.type ? "page" : undefined}
                  className={pillClass(!resolved.type)}
                >
                  Tất cả loại dự án
                </Link>
                {filters.map((t) => (
                  <Link
                    key={t.id}
                    href={buildProjectListUrl({ type: t.slug })}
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
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-site-muted">Khoảng diện tích</p>
                <nav aria-label="Lọc theo khoảng diện tích" className="flex flex-wrap gap-2">
                  <Link
                    href={buildProjectListUrl({ type: resolved.selectedType.slug })}
                    aria-current={!resolved.range ? "page" : undefined}
                    className={pillClass(!resolved.range)}
                  >
                    Tất cả diện tích
                  </Link>
                  {activeRanges.map((r) => (
                    <Link
                      key={r.id}
                      href={buildProjectListUrl({ type: resolved.selectedType!.slug, range: r.id })}
                      aria-current={resolved.range === r.id ? "page" : undefined}
                      className={pillClass(resolved.range === r.id)}
                    >
                      {formatAreaRange(r.minSqm, r.maxSqm)}
                    </Link>
                  ))}
                </nav>
              </div>
            )}
          </div>
        )}

        {projects.items.length === 0 ? (
          <EmptyState title="Chưa có dự án phù hợp với bộ lọc đã chọn.">
            {(resolved.type || resolved.range) && (
              <ButtonLink href="/du-an/">Xem tất cả dự án</ButtonLink>
            )}
          </EmptyState>
        ) : (
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {projects.items.map((p) => (
              <li key={p.id}><ProjectCard project={p} /></li>
            ))}
          </ul>
        )}

        {projects.totalPages > 1 && (
          <nav aria-label="Phân trang" className="mt-10 flex flex-wrap items-center justify-center gap-2">
            {resolved.page > 1 && (
              <Link
                href={buildProjectListUrl({ type: resolved.type, range: resolved.range, page: resolved.page - 1 })}
                className="flex min-w-10 items-center justify-center rounded bg-site-accent px-3 py-2 text-sm text-site-ink"
              >
                ← Trước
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
                    href={buildProjectListUrl({ type: resolved.type, range: resolved.range, page: n })}
                    className="flex min-w-10 items-center justify-center rounded bg-site-accent px-3 py-2 text-sm text-site-ink hover:bg-site-accent2"
                  >
                    {n}
                  </Link>
                )}
              </span>
            ))}
            {resolved.page < projects.totalPages && (
              <Link
                href={buildProjectListUrl({ type: resolved.type, range: resolved.range, page: resolved.page + 1 })}
                className="flex min-w-10 items-center justify-center rounded bg-site-accent px-3 py-2 text-sm text-site-ink"
              >
                Sau →
              </Link>
            )}
          </nav>
        )}
      </div>
    </>
  );
}
