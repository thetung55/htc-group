import Link from "next/link";
import { siteApi } from "@/lib/site-api";
import { SearchForm } from "@/components/site/search-form";
import { Breadcrumb, EmptyState, MediaImage, postHref, projectHref } from "@/components/site/ui";

/** PAGE-023 — /?s={keyword}[&page=n]. */
export async function SearchResults({ query, page }: { query: string; page: number }) {
  const q = query.trim().slice(0, 200);
  const result = q ? await siteApi.search(q, Math.max(1, page)) : null;
  const visibleItems = (result?.items ?? []).filter((it) => it.type !== "product");
  const pageHref = (n: number) => `/?s=${encodeURIComponent(q)}${n > 1 ? `&page=${n}` : ""}`;

  return (
    <>
      <Breadcrumb items={[{ label: "Tìm kiếm" }]} />
      <div className="site-container py-10">
        <SearchForm defaultValue={q} className="mx-auto mb-8 max-w-xl" />
        <h1 className="text-2xl font-bold text-site-accent">Kết quả tìm kiếm cho: “{q}”</h1>
        {result && <p className="mt-2 text-site-muted">Có {result.totalCount} kết quả</p>}

        {!result || visibleItems.length === 0 ? (
          <EmptyState title="Không tìm thấy kết quả phù hợp.">
            Vui lòng thử lại với từ khóa khác, hoặc xem <Link href="/du-an/" className="text-site-accent underline">tất cả dự án</Link>.
          </EmptyState>
        ) : (
          <>
            <ul className="mt-8 space-y-6">
              {visibleItems.map((it) => {
                const isProject = it.type === "project";
                const href = isProject ? projectHref(it.slug) : postHref(it.slug);
                return (
                  <li key={`${it.type}-${it.slug}`} className="flex gap-4 border-b border-site-line pb-6">
                    <Link href={href} className="block w-28 shrink-0 overflow-hidden rounded bg-site-surface sm:w-40">
                      <MediaImage src={it.coverUrl} alt={it.title} className="aspect-square h-full w-full object-cover" />
                    </Link>
                    <div className="min-w-0">
                      <p className="text-xs uppercase text-site-muted">{isProject ? "Dự án" : "Bài viết"}</p>
                      <h2 className="mt-1 text-lg font-medium text-site-text">
                        <Link href={href} className="hover:text-site-accent">{it.title}</Link>
                      </h2>
                      {it.excerpt && <p className="mt-2 line-clamp-3 text-sm text-site-muted">{it.excerpt}</p>}
                      <Link href={href} className="mt-2 inline-block text-sm text-site-accent hover:underline">Xem chi tiết</Link>
                    </div>
                  </li>
                );
              })}
            </ul>
            {result.totalPages > 1 && (
              <nav aria-label="Phân trang" className="mt-10 flex justify-center gap-3">
                {page > 1 && <Link href={pageHref(page - 1)} className="rounded bg-site-accent px-4 py-2 text-sm text-site-ink">← Trước</Link>}
                <span className="px-2 py-2 text-sm text-site-muted">Trang {page}/{result.totalPages}</span>
                {page < result.totalPages && <Link href={pageHref(page + 1)} className="rounded bg-site-accent px-4 py-2 text-sm text-site-ink">Sau →</Link>}
              </nav>
            )}
          </>
        )}
      </div>
    </>
  );
}
