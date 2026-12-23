import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { notFoundMock, permanentRedirectMock, redirectMock, mockSiteApi } = vi.hoisted(() => ({
  notFoundMock: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  permanentRedirectMock: vi.fn((url: string) => {
    throw new Error(`NEXT_PERMANENT_REDIRECT:${url}`);
  }),
  redirectMock: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
  mockSiteApi: {
    banners: vi.fn(),
    posts: vi.fn(),
    post: vi.fn(),
    postCategories: vi.fn(),
    videos: vi.fn(),
    search: vi.fn(),
    projects: vi.fn(),
    projectFilters: vi.fn(),
    project: vi.fn(),
    projectLegacyRedirect: vi.fn(),
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  notFound: () => notFoundMock(),
  permanentRedirect: (url: string) => permanentRedirectMock(url),
  redirect: (url: string) => redirectMock(url),
}));
vi.mock("@/lib/site-api", () => ({ siteApi: mockSiteApi }));
vi.mock("@/services/auth.service", () => ({ authService: { logout: vi.fn() } }));

import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { SearchResults } from "@/app/(site)/[locale]/search-results";
import PostDetailPage from "@/app/(site)/[locale]/[slug]/page";
import PostCategoryPage from "@/app/(site)/[locale]/category/[slug]/page";
import PostCategoryPagedPage from "@/app/(site)/[locale]/category/[slug]/page/[n]/page";
import ProjectsListingPage from "@/app/(site)/[locale]/du-an/page";
import ProjectDetailPage from "@/app/(site)/[locale]/du-an/[slug]/page";
import { PostListing } from "@/components/site/post-listing";
import HomePage from "@/app/(site)/[locale]/page";
import sitemap from "@/app/sitemap";
import { resolveProjectFilterParams } from "@/lib/project-filter-url";
import { useAuthStore } from "@/stores/auth-store";

describe("Step 3 — Projects admin permissions, public nav, legacy redirects, search and sitemap", () => {
  beforeEach(() => {
    notFoundMock.mockClear();
    permanentRedirectMock.mockClear();
    redirectMock.mockClear();
    Object.values(mockSiteApi).forEach((fn) => fn.mockReset());

    mockSiteApi.banners.mockResolvedValue([]);
    mockSiteApi.videos.mockResolvedValue([]);
    mockSiteApi.postCategories.mockResolvedValue([
      { id: "c-news", name: "Tin tức", slug: "tin-tuc", description: null, imageUrl: null, parentId: null, sortOrder: 1, itemCount: 1 },
    ]);
    mockSiteApi.posts.mockResolvedValue({
      items: [
        { id: "n1", title: "Tin mới", slug: "tin-moi", type: "News", excerpt: "Ex", coverUrl: null, publishedAt: "2026-12-01T00:00:00Z", viewCount: 1, categories: [] },
      ],
      totalCount: 1, pageIndex: 1, pageSize: 12, totalPages: 1, hasPreviousPage: false, hasNextPage: false,
    });
    mockSiteApi.projects.mockResolvedValue({
      items: [
        {
          id: "pr1", title: "Bar Apollo", slug: "bar-apollo", kind: "Project", excerpt: "Mô tả Bar",
          coverUrl: "/uploads/p.webp", projectTypeId: "t-bar", projectType: { id: "t-bar", name: "Bar", slug: "bar" },
          areaSqm: 110, isSticky: false, viewCount: 5, publishStatus: "Published",
          publishedAt: "2026-12-05T00:00:00Z", updatedDate: "2026-12-06T00:00:00Z",
        },
      ],
      totalCount: 1, pageIndex: 1, pageSize: 12, totalPages: 1, hasPreviousPage: false, hasNextPage: false,
    });
    mockSiteApi.projectFilters.mockResolvedValue([
      {
        id: "t-bar", name: "Bar", slug: "bar", sortOrder: 10,
        areaRanges: [
          { id: "r-100", minSqm: 100, maxSqm: 120, sortOrder: 10 },
          { id: "r-900", minSqm: 900, maxSqm: 1000, sortOrder: 20 },
        ],
      },
    ]);
    mockSiteApi.post.mockResolvedValue(null);
    mockSiteApi.project.mockResolvedValue(null);
    mockSiteApi.projectLegacyRedirect.mockResolvedValue(null);
    mockSiteApi.search.mockResolvedValue({
      items: [
        { type: "project", title: "Bar Apollo", slug: "bar-apollo", excerpt: "Bar 110m2", coverUrl: null, publishedAt: "2026-12-05T00:00:00Z" },
      ],
      totalCount: 1, pageIndex: 1, pageSize: 10, totalPages: 1, hasPreviousPage: false, hasNextPage: false,
    });
  });

  it("shows Projects menu items only to users with project permissions and isolates Posts-only users", () => {
    useAuthStore.getState().setAuth({ id: "u1", userName: "posts_only", email: "p@test.local", permissions: ["POSTS.GETALL"] }, "a", "r");
    const r1 = render(<Sidebar />);
    expect(screen.getByRole("link", { name: "Bài viết" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Dự án" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Loại dự án" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Khoảng diện tích" })).not.toBeInTheDocument();
    r1.unmount();

    useAuthStore.getState().setAuth({
      id: "u2", userName: "proj_only", email: "pr@test.local",
      permissions: ["PROJECTS.GETALL", "PROJECTTYPES.GETALL", "PROJECTAREARANGES.GETALL"],
    }, "a", "r");
    render(<Sidebar />);
    expect(screen.getByRole("link", { name: "Dự án" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Loại dự án" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Khoảng diện tích" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Bài viết" })).not.toBeInTheDocument();
  });

  it.each(["vi", "en"] as const)("makes the entire news card a single link in %s", async (locale) => {
    render(await PostListing({ categorySlug: "tin-tuc", page: 1, locale }));
    const card = screen.getByRole("link", { name: "Tin mới" });
    expect(card).toHaveAttribute("href", expect.stringMatching(locale === "en" ? /^\/en\/tin-moi\/?$/ : /^\/tin-moi\/?$/));
    expect(card).toContainElement(screen.getByText("Ex"));
    expect(card.closest("article")?.querySelectorAll("a")).toHaveLength(1);
  });

  it("does not fetch or render news for the removed homepage activities section", async () => {
    render(await HomePage({ searchParams: Promise.resolve({}) }));
    expect(mockSiteApi.posts).not.toHaveBeenCalled();
    expect(screen.queryByRole("heading", { name: "Hoạt động của chúng tôi" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Tin mới" })).not.toBeInTheDocument();
  });

  it("shows Dự án and Tin tức and omits Thiết kế, Thi công and Download from public navigation", () => {
    render(<><Header /><Footer /></>);
    const navLinks = screen.getAllByRole("link").map((a) => ({
      text: a.textContent?.trim(),
      href: (a.getAttribute("href") ?? "").replace(/\/$/, "") || "/",
    }));
    expect(navLinks).toContainEqual({ text: "Dự án", href: "/du-an" });
    expect(navLinks.some((link) => link.href === "/category/du-an-thiet-ke")).toBe(false);
    expect(navLinks).not.toContainEqual({ text: "Thi công", href: "/category/du-an" });
    expect(navLinks).toContainEqual({ text: "Tin tức", href: "/category/tin-tuc" });
    expect(navLinks).not.toContainEqual({ text: "Download", href: "/download" });
  });

  it("omits the separate Design link from English header and footer", () => {
    render(<><Header locale="en" /><Footer locale="en" /></>);
    expect(screen.queryByRole("link", { name: "Design" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Projects" }).length).toBeGreaterThan(0);
  });

  it("renders HomePage projects section from siteApi.projects and links Xem tất cả to /du-an/", async () => {
    const jsx = await HomePage({ searchParams: Promise.resolve({}) });
    render(jsx);
    expect(mockSiteApi.projects).toHaveBeenCalled();
    expect(screen.getByText("Bar Apollo")).toBeInTheDocument();
    const allLink = screen.getByRole("link", { name: "Xem tất cả" });
    expect((allLink.getAttribute("href") ?? "").replace(/\/$/, "")).toBe("/du-an");
  });

  it("issues 308 permanentRedirect from legacy project slug to /du-an/{slug}/, while resolving News with same slug as new project", async () => {
    mockSiteApi.post.mockResolvedValueOnce(null);
    mockSiteApi.projectLegacyRedirect.mockResolvedValueOnce({ slug: "bar-apollo" });
    await expect(PostDetailPage({ params: Promise.resolve({ slug: "old-bar-apollo" }) }))
      .rejects.toThrow("NEXT_PERMANENT_REDIRECT:/du-an/bar-apollo/");

    // Same slug as a brand-new project: News post resolves directly at /{slug}/
    mockSiteApi.post.mockResolvedValueOnce({
      id: "n-same", title: "Tin cùng slug", slug: "shared-slug", type: "News",
      excerpt: "News", contentHtml: "<p>News</p>", coverUrl: null, viewCount: 1,
      publishedAt: "2026-12-01T00:00:00Z", seoTitle: null, seoDescription: null,
      categories: [], previous: null, next: null,
    });
    const jsx = await PostDetailPage({ params: Promise.resolve({ slug: "shared-slug" }) });
    render(jsx);
    expect(screen.getByRole("heading", { name: "Tin cùng slug" })).toBeInTheDocument();
    expect(permanentRedirectMock).toHaveBeenCalledTimes(1);
  });

  it("serves the legacy construction category from projects API by Kind", async () => {
    const jsx1 = await PostListing({ categorySlug: "du-an", page: 1 });
    render(jsx1);
    expect(mockSiteApi.projects).toHaveBeenCalledWith(expect.objectContaining({ kind: "Project", page: 1 }));
  });

  it.each(["vi", "en"] as const)("redirects legacy Design category and pagination to Projects in %s", async (locale) => {
    const target = locale === "en" ? "/en/du-an/" : "/du-an/";
    const params = { locale, slug: "du-an-thiet-ke" };
    await expect(PostCategoryPage({ params: Promise.resolve(params) })).rejects.toThrow(`NEXT_PERMANENT_REDIRECT:${target}`);
    await expect(PostCategoryPagedPage({ params: Promise.resolve({ ...params, n: "2" }) })).rejects.toThrow(`NEXT_PERMANENT_REDIRECT:${target}`);
    expect(mockSiteApi.projects).not.toHaveBeenCalled();
  });

  it("links search results of type project to /du-an/{slug}/ and includes projects in sitemap", async () => {
    const jsx = await SearchResults({ query: "Apollo", page: 1 });
    render(jsx);
    const titleLink = screen.getByRole("heading", { name: "Bar Apollo" }).querySelector("a");
    expect((titleLink?.getAttribute("href") ?? "").replace(/\/$/, "")).toBe("/du-an/bar-apollo");

    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/du-an/"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/du-an/bar-apollo/"))).toBe(true);
  });

  it("renders dependent project type & area range filters, redirects invalid/hidden selections keeping valid ones, and returns 404 for draft project detail", async () => {
    const filters = [
      {
        id: "t-bar", name: "Bar", slug: "bar", sortOrder: 10,
        areaRanges: [
          { id: "r-100", minSqm: 100, maxSqm: 120, sortOrder: 10 },
          { id: "r-900", minSqm: 900, maxSqm: 1000, sortOrder: 20 },
        ],
      },
      { id: "t-kara", name: "Karaoke", slug: "karaoke", sortOrder: 20, areaRanges: [] },
    ];
    mockSiteApi.projectFilters.mockResolvedValue(filters);

    // Valid selection: Bar + 100-120 m²
    const jsx = await ProjectsListingPage({ searchParams: Promise.resolve({ type: "bar", range: "r-100" }) });
    render(jsx);
    expect(screen.getByText("100–120 m²")).toBeInTheDocument();
    expect(screen.getByText("900–1.000 m²")).toBeInTheDocument();
    // Clicking another type (Karaoke) clears range and starts at page 1
    const karaokeHref = screen.getByRole("link", { name: "Karaoke" }).getAttribute("href");
    expect(karaokeHref).toMatch(/^\/du-an\/?\?type=karaoke$/);

    // Invalid/hidden range for valid type keeps valid type and resets to page 1
    const rHiddenRange = resolveProjectFilterParams({ type: "bar", range: "r-hidden", page: "3" }, filters);
    expect(rHiddenRange.needsRedirect).toBe(true);
    expect(rHiddenRange.canonicalUrl).toBe("/du-an/?type=bar");

    // Unknown type drops both type and range
    await expect(ProjectsListingPage({ searchParams: Promise.resolve({ type: "deleted", range: "r-100", page: "2" }) }))
      .rejects.toThrow("NEXT_REDIRECT:/du-an/");

    // Draft / missing project detail returns 404
    mockSiteApi.project.mockResolvedValueOnce(null);
    await expect(ProjectDetailPage({ params: Promise.resolve({ slug: "draft-project" }) }))
      .rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("renders active project types in footer column 3 linking to filtered /du-an/ URLs", () => {
    render(
      <Footer
        projectTypes={[
          { id: "t-bar", name: "Bar", slug: "bar", sortOrder: 10, areaRanges: [] },
          { id: "t-kara", name: "Karaoke", slug: "karaoke", sortOrder: 20, areaRanges: [] },
        ]}
      />
    );
    expect(screen.getByText("Loại dự án")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Bar" }).getAttribute("href")).toMatch(/^\/du-an\/?\?type=bar$/);
    expect(screen.getByRole("link", { name: "Karaoke" }).getAttribute("href")).toMatch(/^\/du-an\/?\?type=karaoke$/);
  });
});
