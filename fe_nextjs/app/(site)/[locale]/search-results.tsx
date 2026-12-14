import Link from "next/link";
import { siteApi } from "@/lib/site-api";
import { getDictionary, localizedHref, type Locale } from "@/lib/i18n";
import { SearchForm } from "@/components/site/search-form";
import { Breadcrumb, EmptyState, MediaImage, postHref, projectHref } from "@/components/site/ui";

/** PAGE-023 — /?s={keyword}[&page=n] or /en/?s={keyword}[&page=n]. */
export async function SearchResults({ query, page, locale = "vi" }: { query: string; page: number; locale?: Locale }) {
  const q = query.trim().slice(0, 200);
  const currentPage = Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1;
  const result = q ? await siteApi.search(q, currentPage, locale) : null;
  const visibleItems = (result?.items ?? []).filter((it) => it.type !== "product");
  const d = getDictionary(locale);
  const homeBase = localizedHref("/", locale);
  const pageHref = (n: number) => `${homeBase}?s=${encodeURIComponent(q)}${n > 1 ? `&page=${n}` : ""}`;

  return (
    <>
      <Breadcrumb items={[{ label: d.search.breadcrumb }]} locale={locale} />
      <div className="site-container py-10">
        <SearchForm defaultValue={q} locale={locale} className="mx-auto mb-8 max-w-xl" />
        <h1 className="break-words text-xl font-bold text-site-accent sm:text-2xl">{d.search.headingPrefix} “{q}”</h1>
        {result && <p className="mt-2 text-site-muted">{d.search.totalCount(result.totalCount)}</p>}

        {!result || visibleItems.length === 0 ? (
          <EmptyState title={d.search.emptyTitle}>
            {d.search.emptyHintBefore}
            <Link href={localizedHref("/du-an/", locale)} className="text-site-accent underline">{d.search.emptyHintLink}</Link>
            {d.search.emptyHintAfter}
          </EmptyState>
        ) : (
          <>
            <ul className="mt-8 space-y-6">
              {visibleItems.map((it) => {
                const isProject = it.type === "project";
                const href = isProject ? projectHref(it.slug, locale) : postHref(it.slug, locale);
                return (
                  <li key={`${it.type}-${it.slug}`} className="flex gap-3.5 border-b border-site-line pb-6 sm:gap-4">
                    <Link href={href} className="block w-24 shrink-0 overflow-hidden rounded bg-site-surface sm:w-40">
                      <MediaImage src={it.coverUrl} alt={it.title} className="aspect-square h-full w-full object-cover" />
                    </Link>
                    <div className="min-w-0">
                      <p className="text-xs uppercase text-site-muted">{isProject ? d.search.typeProject : d.search.typePost}</p>
                      <h2 className="mt-1 text-lg font-medium text-site-text">
                        <Link href={href} className="hover:text-site-accent">{it.title}</Link>
                      </h2>
                      {it.excerpt && <p className="mt-2 line-clamp-3 text-sm text-site-muted">{it.excerpt}</p>}
                      <Link href={href} className="mt-2 inline-block text-sm text-site-accent hover:underline">{d.search.viewDetail}</Link>
                    </div>
                  </li>
                );
              })}
            </ul>
            {result.totalPages > 1 && (
              <nav aria-label={d.pagination.aria} className="mt-10 flex flex-wrap justify-center gap-3">
                {currentPage > 1 && <Link href={pageHref(currentPage - 1)} className="rounded bg-site-accent px-4 py-2 text-sm text-site-ink">{d.pagination.prev}</Link>}
                <span className="px-2 py-2 text-sm text-site-muted">{d.search.pageOf(currentPage, result.totalPages)}</span>
                {currentPage < result.totalPages && <Link href={pageHref(currentPage + 1)} className="rounded bg-site-accent px-4 py-2 text-sm text-site-ink">{d.pagination.next}</Link>}
              </nav>
            )}
          </>
        )}
      </div>
    </>
  );
}
