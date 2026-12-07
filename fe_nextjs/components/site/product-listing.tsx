import { notFound } from "next/navigation";
import { siteApi } from "@/lib/site-api";
import { Breadcrumb, CategorySidebar, EmptyState, PageHero, Pagination, ProductCard, ButtonLink } from "./ui";

const PAGE_SIZE = 16;

/** PAGE-004 / PAGE-005 — /san-pham[/page/n] and /danh-muc-san-pham/{slug}[/page/n]. */
export async function ProductListing({ categorySlug, page }: { categorySlug?: string; page: number }) {
  const [categories, products] = await Promise.all([
    siteApi.productCategories(),
    siteApi.products({ category: categorySlug, page, pageSize: PAGE_SIZE }),
  ]);
  const category = categorySlug ? categories.find((c) => c.slug === categorySlug) : undefined;
  if (categorySlug && !category) notFound();
  // A page number past the end is a URL that does not exist (FR-071).
  if (page > 1 && page > products.totalPages) notFound();

  const base = category ? `/danh-muc-san-pham/${category.slug}/` : "/san-pham/";
  const crumbs = category
    ? [{ label: "Sản phẩm", href: "/san-pham/" }, { label: category.name }]
    : [{ label: "Sản phẩm" }];

  return (
    <>
      <PageHero title={category?.name ?? "Sản phẩm"} />
      <Breadcrumb items={crumbs} />
      <div className="site-container grid gap-10 py-10 lg:grid-cols-[257px_1fr]">
        <CategorySidebar
          title="Danh Mục Sản Phẩm"
          categories={categories}
          activeSlug={category?.slug}
          hrefFor={(slug) => `/danh-muc-san-pham/${slug}/`}
          allHref="/san-pham/"
          allLabel="Tất cả sản phẩm"
        />
        <div>
          {products.items.length === 0 ? (
            <EmptyState title="Chưa có sản phẩm trong danh mục này.">
              <ButtonLink href="/san-pham/">Xem tất cả sản phẩm</ButtonLink>
            </EmptyState>
          ) : (
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4 xl:gap-5">
              {products.items.map((p) => (
                <li key={p.id}><ProductCard product={p} /></li>
              ))}
            </ul>
          )}
          <Pagination base={base} page={page} totalPages={products.totalPages} />
        </div>
      </div>
    </>
  );
}
