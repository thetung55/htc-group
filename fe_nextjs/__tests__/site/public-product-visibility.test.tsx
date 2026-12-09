import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { notFoundMock, mockSiteApi } = vi.hoisted(() => ({
  notFoundMock: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  mockSiteApi: {
    banners: vi.fn(),
    posts: vi.fn(),
    post: vi.fn(),
    postCategories: vi.fn(),
    projects: vi.fn(),
    projectFilters: vi.fn(),
    project: vi.fn(),
    projectLegacyRedirect: vi.fn(),
    videos: vi.fn(),
    search: vi.fn(),
    // Legacy methods kept on mock so the RED test can run before they are removed from siteApi
    productCategories: vi.fn(),
    featuredProducts: vi.fn(),
    products: vi.fn(),
    product: vi.fn(),
    relatedProducts: vi.fn(),
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  notFound: () => notFoundMock(),
  permanentRedirect: vi.fn(),
}));

vi.mock("@/lib/site-api", () => ({
  siteApi: mockSiteApi,
}));

import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { BannerSlider } from "@/components/site/banner-slider";
import { RichContent } from "@/components/site/ui";
import { NotFoundContent } from "@/components/site/not-found-content";
import HomePage from "@/app/(site)/[locale]/page";
import { SearchResults } from "@/app/(site)/[locale]/search-results";
import PostDetailPage from "@/app/(site)/[locale]/[slug]/page";
import RemovedProductsPage from "@/app/(site)/[locale]/san-pham/page";
import RemovedProductSubpathPage from "@/app/(site)/[locale]/san-pham/[...slug]/page";
import RemovedProductCategoriesPage from "@/app/(site)/[locale]/danh-muc-san-pham/page";
import RemovedProductCategorySubpathPage from "@/app/(site)/[locale]/danh-muc-san-pham/[...slug]/page";
import sitemap from "@/app/sitemap";

function assertNoProductLinks(container: HTMLElement) {
  const hrefs = Array.from(container.querySelectorAll("a")).map((a) => a.getAttribute("href") ?? "");
  const bad = hrefs.filter((h) => {
    if (/^https?:\/\//i.test(h)) {
      const u = new URL(h);
      if (!["localhost", "htc-light.vn", "www.htc-light.vn", "t-design.vn", "www.t-design.vn"].includes(u.hostname.toLowerCase())) {
        return false;
      }
      return /^\/(?:(?:vi|en)\/)?(?:san-pham|danh-muc-san-pham)(?:\/|$)/i.test(u.pathname);
    }
    return /^\/(?:(?:vi|en)\/)?(?:san-pham|danh-muc-san-pham)(?:\/|$|\?|#)/i.test(h);
  });
  expect(bad).toEqual([]);
}

describe("Step 1 — Public product visibility removal", () => {
  beforeEach(() => {
    notFoundMock.mockClear();
    Object.values(mockSiteApi).forEach((fn) => fn.mockReset());

    mockSiteApi.banners.mockResolvedValue([
      { id: "b1", title: "Banner Product Relative", imageUrl: "/uploads/b1.webp", linkUrl: "/san-pham/beam-230/", sortOrder: 1 },
      { id: "b2", title: "Banner Post", imageUrl: "/uploads/b2.webp", linkUrl: "/category/du-an/", sortOrder: 2 },
    ]);
    mockSiteApi.posts.mockResolvedValue({
      items: [
        { id: "p1", title: "Dự án Bar A", slug: "du-an-bar-a", type: "Project", excerpt: "Mô tả", coverUrl: "/uploads/p1.webp", publishedAt: "2026-12-01T00:00:00Z", viewCount: 10 },
      ],
      totalCount: 1,
      pageIndex: 1,
      pageSize: 12,
      totalPages: 1,
      hasPreviousPage: false,
      hasNextPage: false,
    });
    mockSiteApi.post.mockResolvedValue(null);
    mockSiteApi.projects.mockResolvedValue({
      items: [
        { id: "prj1", title: "Dự án Bar A", slug: "du-an-bar-a", kind: "Project", excerpt: "Mô tả", coverUrl: "/uploads/p1.webp", projectTypeId: null, projectType: null, areaSqm: null, isSticky: false, viewCount: 5, publishedAt: "2026-12-01T00:00:00Z", updatedDate: null },
      ],
      totalCount: 1, pageIndex: 1, pageSize: 12, totalPages: 1, hasPreviousPage: false, hasNextPage: false,
    });
    mockSiteApi.projectFilters.mockResolvedValue([]);
    mockSiteApi.project.mockResolvedValue(null);
    mockSiteApi.projectLegacyRedirect.mockResolvedValue(null);
    mockSiteApi.postCategories.mockResolvedValue([
      { id: "c1", name: "Dự án", slug: "du-an", description: null, imageUrl: null, parentId: null, sortOrder: 1, itemCount: 1 },
    ]);
    mockSiteApi.videos.mockResolvedValue([]);
    mockSiteApi.search.mockResolvedValue({
      items: [],
      totalCount: 0,
      pageIndex: 1,
      pageSize: 10,
      totalPages: 0,
      hasPreviousPage: false,
      hasNextPage: false,
    });
    mockSiteApi.productCategories.mockResolvedValue([
      { id: "pc1", name: "Effect Light", slug: "effect-light", description: null, imageUrl: "/uploads/pc1.webp", parentId: null, sortOrder: 1, itemCount: 5 },
    ]);
    mockSiteApi.featuredProducts.mockResolvedValue([
      { id: "pr1", name: "Beam 230", slug: "beam-230", shortDescription: "Đèn beam", coverUrl: "/uploads/pr1.webp", publishedAt: "2026-12-01T00:00:00Z", showOnHome: true },
    ]);
    mockSiteApi.products.mockResolvedValue({
      items: [
        { id: "pr1", name: "Beam 230", slug: "beam-230", shortDescription: "Đèn beam", coverUrl: "/uploads/pr1.webp", publishedAt: "2026-12-01T00:00:00Z", showOnHome: true },
      ],
      totalCount: 1,
      pageIndex: 1,
      pageSize: 100,
      totalPages: 1,
      hasPreviousPage: false,
      hasNextPage: false,
    });
  });

  it("removes product links from desktop and mobile navigation", async () => {
    const user = userEvent.setup();
    const { container } = render(<Header />);
    assertNoProductLinks(container);
    expect(screen.queryByRole("link", { name: /Sản phẩm/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Xem thêm/i }));
    assertNoProductLinks(container);
    expect(screen.queryByRole("link", { name: /Sản phẩm/i })).not.toBeInTheDocument();
  });

  it("removes product categories column and product links from footer", () => {
    const { container } = render(<Footer />);
    assertNoProductLinks(container);
    expect(screen.queryByText(/Danh mục sản phẩm/i)).not.toBeInTheDocument();
  });

  it("strips links to relative, localized, and same-domain product URLs on banners while keeping images and valid links", () => {
    const { container } = render(
      <BannerSlider
        banners={[
          { id: "1", title: "Rel", imageUrl: "/uploads/1.webp", linkUrl: "/san-pham/beam-230/", sortOrder: 1 },
          { id: "2", title: "Loc", imageUrl: "/uploads/2.webp", linkUrl: "/en/danh-muc-san-pham/ktv/", sortOrder: 2 },
          { id: "3", title: "AbsLocal", imageUrl: "/uploads/3.webp", linkUrl: "http://localhost:3000/san-pham/laser/", sortOrder: 3 },
          { id: "4", title: "AbsLegacy", imageUrl: "/uploads/4.webp", linkUrl: "https://htc-light.vn/vi/san-pham/moving/", sortOrder: 4 },
          { id: "5", title: "Valid", imageUrl: "/uploads/5.webp", linkUrl: "/category/du-an/", sortOrder: 5 },
          { id: "6", title: "External", imageUrl: "/uploads/6.webp", linkUrl: "https://partner.example.com/san-pham/ok", sortOrder: 6 },
        ]}
      />
    );

    expect(container.querySelectorAll("img")).toHaveLength(6);
    assertNoProductLinks(container);
    const links = Array.from(container.querySelectorAll("a")).map((a) => (a.getAttribute("href") ?? "").replace(/\/$/, ""));
    expect(links).toEqual(["/category/du-an", "https://partner.example.com/san-pham/ok"]);
  });

  it("unwraps product links inside RichContent HTML while keeping inner text, images, and non-product links", () => {
    const html = [
      `<p>Xem <a href="/san-pham/beam-230/"><strong>Beam 230</strong></a> ngay.</p>`,
      `<p><a href="https://htc-light.vn/en/danh-muc-san-pham/ktv/"><img src="/uploads/a.webp" alt="KTV" /></a></p>`,
      `<p><a href="http://localhost:3000/vi/san-pham/?page=2">Danh sách</a></p>`,
      `<p><a href="/tin-tuc-moi/">Bài viết hợp lệ</a> và <a href="https://other.example/san-pham/x">Link ngoài</a></p>`,
    ].join("");

    const { container } = render(<RichContent html={html} />);
    assertNoProductLinks(container);
    expect(container.textContent).toContain("Beam 230");
    expect(container.textContent).toContain("Danh sách");
    expect(container.querySelector("img[alt='KTV']")).toBeInTheDocument();
    expect(Array.from(container.querySelectorAll("a")).map((a) => a.getAttribute("href"))).toEqual([
      "/tin-tuc-moi/",
      "https://other.example/san-pham/x",
    ]);
  });

  it("removes product categories and featured products sections from HomePage", async () => {
    const jsx = await HomePage({ searchParams: Promise.resolve({}) });
    const { container } = render(jsx);
    assertNoProductLinks(container);
    expect(screen.queryByText(/Danh mục sản phẩm/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Sản phẩm nổi bật/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Beam 230")).not.toBeInTheDocument();
  });

  it("removes product links from SearchResults empty state and results and from NotFoundContent", async () => {
    const jsx = await SearchResults({ query: "beam", page: 1 });
    const { container } = render(jsx);
    assertNoProductLinks(container);

    const nf = render(<NotFoundContent />);
    assertNoProductLinks(nf.container);
  });

  it("excludes product and product-category URLs from sitemap", async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls.some((u) => /\/(?:san-pham|danh-muc-san-pham)(?:\/|$)/i.test(u))).toBe(false);
    expect(urls.some((u) => u.endsWith("/du-an-bar-a/"))).toBe(true);
  });

  it("blocks dynamic [slug] route from resolving san-pham or danh-muc-san-pham", async () => {
    await expect(PostDetailPage({ params: Promise.resolve({ slug: "san-pham" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockSiteApi.post).not.toHaveBeenCalled();

    await expect(PostDetailPage({ params: Promise.resolve({ slug: "danh-muc-san-pham" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockSiteApi.post).not.toHaveBeenCalled();
  });

  it("returns explicit 404 from removed product and product-category route handlers", () => {
    expect(() => RemovedProductsPage()).toThrow("NEXT_NOT_FOUND");
    expect(() => RemovedProductSubpathPage()).toThrow("NEXT_NOT_FOUND");
    expect(() => RemovedProductCategoriesPage()).toThrow("NEXT_NOT_FOUND");
    expect(() => RemovedProductCategorySubpathPage()).toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalledTimes(4);
  });
});
