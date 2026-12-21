import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import type { SiteAppearance, HomeContentData } from "@/types/content";

const mocks = vi.hoisted(() => ({
  banners: vi.fn(),
  projects: vi.fn(),
  posts: vi.fn(),
  videos: vi.fn(),
  projectFilters: vi.fn(),
  homeContent: vi.fn(),
  siteAppearance: vi.fn(),
  postPublic: vi.fn(),
  cookies: vi.fn(),
  pathname: "/",
  permissions: [] as string[],
}));

vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  notFound: () => { throw new Error("NEXT_NOT_FOUND"); },
}));

vi.mock("@/stores/auth-store", () => ({
  useAuthStore: (selector?: (s: { user: { userName: string; email: string; permissions: string[] } | null; logout: () => void }) => unknown) => {
    const state = {
      user: { userName: "tester", email: "tester@htc.vn", permissions: mocks.permissions },
      logout: vi.fn(),
    };
    return selector ? selector(state) : state;
  },
}));

vi.mock("@/lib/site-api", () => ({
  siteApi: {
    banners: mocks.banners,
    projects: mocks.projects,
    posts: mocks.posts,
    videos: mocks.videos,
    projectFilters: mocks.projectFilters,
    homeContent: mocks.homeContent,
    siteAppearance: mocks.siteAppearance,
  },
}));

vi.mock("@/lib/site-client", () => ({ postPublic: mocks.postPublic }));

import HomePage from "@/app/(site)/[locale]/page";
import SiteLayout, { generateMetadata as generateSiteMetadata } from "@/app/(site)/[locale]/layout";
import { generateMetadata as generateBackofficeMetadata } from "@/app/(backoffice)/layout";
import { ThemeSwitcher } from "@/components/site/theme-switcher";
import { Header } from "@/components/site/header";
import { Sidebar } from "@/components/layout/sidebar";
import { getDictionary } from "@/lib/i18n";
import {
  buildSiteIcons,
  DEFAULT_APPLE_ICON_PNG,
  DEFAULT_FAVICON_ICO,
  DEFAULT_FAVICON_PNG,
  parseThemeMode,
  THEME_COOKIE_NAME,
} from "@/lib/site-theme";

const emptyPaged = {
  items: [],
  totalCount: 0,
  pageIndex: 1,
  pageSize: 12,
  totalPages: 0,
  hasPreviousPage: false,
  hasNextPage: false,
};

const customAppearance: SiteAppearance = {
  lightLogoMediaId: "l-1",
  lightLogoUrl: "/uploads/logo-light.png",
  darkLogoMediaId: "d-1",
  darkLogoUrl: "/uploads/logo-dark.png",
  fontFamily: "Be Vietnam Pro",
  lightPrimaryColor: "#1a56db",
  lightBackgroundColor: "#f8fafc",
  lightTextColor: "#0f172a",
  darkPrimaryColor: "#38bdf8",
  darkBackgroundColor: "#0b1120",
  darkTextColor: "#e2e8f0",
  supportedFonts: ["Roboto", "Be Vietnam Pro", "Inter", "Noto Sans", "Montserrat", "Plus Jakarta Sans"],
};

describe("Step 4 — Homepage content (Partners & Testimonials) and Light/Dark appearance", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.banners.mockResolvedValue([]);
    mocks.projects.mockResolvedValue(emptyPaged);
    mocks.posts.mockResolvedValue(emptyPaged);
    mocks.videos.mockResolvedValue([]);
    mocks.projectFilters.mockResolvedValue([]);
    mocks.homeContent.mockResolvedValue({ partners: [], testimonials: [] } satisfies HomeContentData);
    mocks.siteAppearance.mockResolvedValue(customAppearance);
    mocks.cookies.mockResolvedValue({ get: () => undefined });
    mocks.permissions = [];
    document.cookie = `${THEME_COOKIE_NAME}=; Path=/; Max-Age=0`;
  });

  it("hides Partners and Testimonials sections on homepage when both lists are empty", async () => {
    const jsx = await HomePage({ searchParams: Promise.resolve({}) });
    render(jsx);

    expect(screen.queryByRole("heading", { name: /đối tác/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /khách hàng nói về chúng tôi/i })).not.toBeInTheDocument();
  });

  it.each([
    { locale: "vi", title: "Đăng ký tư vấn", button: "Gửi yêu cầu tư vấn" },
    { locale: "en", title: "Request a Consultation", button: "Send Consultation Request" },
  ] as const)("accepts a consultation request on the $locale homepage", async ({ locale, title, button }) => {
    mocks.postPublic.mockResolvedValue({ success: true, data: { id: "contact-1" }, message: "", errors: [] });
    const jsx = await HomePage({ params: Promise.resolve({ locale }), searchParams: Promise.resolve({}) });
    render(jsx);

    const f = getDictionary(locale).contact.form;
    const section = within(screen.getByRole("region", { name: title }));
    fireEvent.change(section.getByLabelText(f.fullName, { exact: false }), { target: { value: "Nguyen Van A" } });
    fireEvent.change(section.getByLabelText(f.email, { exact: false }), { target: { value: "guest@example.com" } });
    fireEvent.change(section.getByLabelText(f.phone), { target: { value: "0901234567" } });
    fireEvent.change(section.getByLabelText(f.company), { target: { value: "Example Venue" } });
    fireEvent.change(section.getByLabelText(f.message, { exact: false }), { target: { value: "Beer Garden 200m2" } });
    fireEvent.click(section.getByRole("button", { name: button }));

    expect(await section.findByRole("status")).toHaveTextContent(f.ok);
    expect(mocks.postPublic).toHaveBeenCalledWith("/contact-messages", {
      fullName: "Nguyen Van A",
      email: "guest@example.com",
      phone: "0901234567",
      company: "Example Venue",
      message: "Beer Garden 200m2",
      sourcePage: window.location.pathname,
    });
  });

  it("renders Partners and Testimonials in saved order when active items exist", async () => {
    mocks.homeContent.mockResolvedValue({
      partners: [
        { id: "p-1", name: "Partner Alpha", logoMediaId: "m-1", logoUrl: "/uploads/p1.png", websiteUrl: "https://alpha.example.com", sortOrder: 1, isActive: true },
        { id: "p-2", name: "Partner Beta", logoMediaId: "m-2", logoUrl: "/uploads/p2.png", websiteUrl: null, sortOrder: 2, isActive: true },
      ],
      testimonials: [
        { id: "t-1", authorName: "Anh Minh", roleOrCompany: "Chủ đầu tư Sky Bar", avatarMediaId: "m-3", avatarUrl: "/uploads/a1.png", quote: "Hệ thống ánh sáng cực kỳ ổn định.", sortOrder: 1, isActive: true },
        { id: "t-2", authorName: "Chị Lan", roleOrCompany: "Giám đốc Lounge", avatarMediaId: null, avatarUrl: null, quote: "Thi công đúng tiến độ cam kết.", sortOrder: 2, isActive: true },
      ],
    } satisfies HomeContentData);

    const jsx = await HomePage({ searchParams: Promise.resolve({}) });
    const { container } = render(jsx);

    expect(screen.getByRole("heading", { name: /đối tác/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /khách hàng nói về chúng tôi/i })).toBeInTheDocument();

    const partnerLink = screen.getByRole("link", { name: /Partner Alpha/i });
    expect(partnerLink).toHaveAttribute("href", "https://alpha.example.com");

    const textContent = container.textContent ?? "";
    expect(textContent.indexOf("Partner Alpha")).toBeLessThan(textContent.indexOf("Partner Beta"));
    expect(textContent.indexOf("Anh Minh")).toBeLessThan(textContent.indexOf("Chị Lan"));
    expect(screen.getByText(/Hệ thống ánh sáng cực kỳ ổn định/)).toBeInTheDocument();
  });

  it("applies custom colors, font, light/dark logos, and SSR cookie theme on SiteLayout", async () => {
    mocks.cookies.mockResolvedValue({ get: (name: string) => (name === THEME_COOKIE_NAME ? { value: "light" } : undefined) });

    const jsx = await SiteLayout({ children: <div>Noi dung trang</div>, params: Promise.resolve({ locale: "vi" }) });
    const { container } = render(jsx);

    const themeRoot = container.querySelector(".site-theme") as HTMLElement | null;
    expect(themeRoot).not.toBeNull();
    expect(themeRoot?.getAttribute("data-theme")).toBe("light");
    expect(themeRoot?.style.getPropertyValue("--cfg-light-bg")).toBe("#f8fafc");
    expect(themeRoot?.style.getPropertyValue("--cfg-light-text")).toBe("#0f172a");
    expect(themeRoot?.style.getPropertyValue("--cfg-light-primary")).toBe("#1a56db");
    expect(themeRoot?.style.getPropertyValue("--cfg-dark-bg")).toBe("#0b1120");
    expect(themeRoot?.style.getPropertyValue("--cfg-dark-text")).toBe("#e2e8f0");
    expect(themeRoot?.style.getPropertyValue("--cfg-dark-primary")).toBe("#38bdf8");
    expect(themeRoot?.style.getPropertyValue("--site-font-family")).toContain("--font-be-vietnam-pro");

    const lightLogos = container.querySelectorAll('img[src="/uploads/logo-light.png"]');
    const darkLogos = container.querySelectorAll('img[src="/uploads/logo-dark.png"]');
    expect(lightLogos.length).toBeGreaterThan(0);
    expect(darkLogos.length).toBeGreaterThan(0);
  });

  it("defaults to dark mode and falls back legacy system or invalid theme cookies to dark", async () => {
    expect(parseThemeMode(undefined)).toBe("dark");
    expect(parseThemeMode("system")).toBe("dark");
    expect(parseThemeMode("invalid-value")).toBe("dark");
    expect(parseThemeMode("dark; evil=1")).toBe("dark");
    expect(parseThemeMode("light")).toBe("light");
    expect(parseThemeMode("dark")).toBe("dark");

    mocks.cookies.mockResolvedValue({ get: () => ({ value: "not-a-valid-theme" }) });
    const jsx = await SiteLayout({ children: <div>Noi dung</div>, params: Promise.resolve({ locale: "vi" }) });
    const { container } = render(jsx);
    expect(container.querySelector(".site-theme")?.getAttribute("data-theme")).toBe("dark");
  });

  it("ThemeSwitcher renders only Dark and Light modes horizontally and switches data-theme live", () => {
    const { container } = render(
      <div className="site-theme" data-theme="dark">
        <ThemeSwitcher initialTheme="dark" />
      </div>
    );

    const group = screen.getByRole("group", { name: "Chế độ giao diện" });
    expect(group.className).toContain("grid-cols-2");
    expect(group.className).not.toContain("inline-flex");

    const lightBtn = screen.getByRole("button", { name: "Sáng" });
    const darkBtn = screen.getByRole("button", { name: "Tối" });
    expect(screen.queryByRole("button", { name: /Theo hệ thống|System/i })).not.toBeInTheDocument();

    expect(darkBtn).toHaveAttribute("aria-pressed", "true");
    expect(lightBtn).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(lightBtn);
    expect(lightBtn).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector(".site-theme")?.getAttribute("data-theme")).toBe("light");
    expect(document.cookie).toContain(`${THEME_COOKIE_NAME}=light`);

    fireEvent.click(darkBtn);
    expect(darkBtn).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector(".site-theme")?.getAttribute("data-theme")).toBe("dark");
    expect(document.cookie).toContain(`${THEME_COOKIE_NAME}=dark`);
  });

  it("keeps desktop, mobile bar, and mobile menu ThemeSwitcher instances in sync and renders mobile menu outside header", () => {
    const { container } = render(
      <div className="site-theme" data-theme="dark">
        <Header initialTheme="dark" locale="vi" />
      </div>
    );

    // Click "Sáng" in the first rendered ThemeSwitcher (desktop/mobile bar)
    const lightButtonsBefore = screen.getAllByRole("button", { name: "Sáng" });
    fireEvent.click(lightButtonsBefore[0]);

    // Open mobile menu overlay and verify it renders outside <header> (not trapped by backdrop-blur/transform)
    fireEvent.click(screen.getByRole("button", { name: /Xem thêm/i }));
    const headerEl = container.querySelector("header");
    const mobileMenu = container.querySelector("#mobile-menu");
    expect(headerEl).not.toBeNull();
    expect(mobileMenu).not.toBeNull();
    expect(headerEl?.contains(mobileMenu)).toBe(false);
    expect(document.body.style.overflow).toBe("hidden");

    // Verify ALL 3 ThemeSwitcher instances show "Sáng" active
    const lightButtonsAfter = screen.getAllByRole("button", { name: "Sáng" });
    expect(lightButtonsAfter.length).toBe(3);
    for (const btn of lightButtonsAfter) {
      expect(btn).toHaveAttribute("aria-pressed", "true");
    }

    // Close mobile menu and verify body scroll lock is released
    fireEvent.click(screen.getByRole("button", { name: /Đóng menu/i }));
    expect(document.body.style.overflow).toBe("");
  });

  it("shows Partners, Testimonials, and Site Appearance in admin sidebar only when permitted", () => {
    mocks.permissions = ["PARTNERS.GETALL", "SITEAPPEARANCE.GET"];
    render(<Sidebar />);

    expect(screen.getByRole("link", { name: /Đối tác/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Giao diện/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Nhận xét/i })).not.toBeInTheDocument();
  });

  it("uses backend darkLogoUrl for favicon metadata on site and backoffice, falling back to default Raven Black icon", async () => {
    // 1. Uploaded dark logo (relative /uploads/... path)
    const siteMeta = await generateSiteMetadata({ params: Promise.resolve({ locale: "vi" }) });
    expect(siteMeta.icons).toEqual({
      icon: [{ url: "/uploads/logo-dark.png" }],
      shortcut: ["/uploads/logo-dark.png"],
      apple: [{ url: "/uploads/logo-dark.png" }],
    });

    // 2. Uploaded dark logo (R2 absolute HTTPS URL) on backoffice layout
    mocks.siteAppearance.mockResolvedValueOnce({
      ...customAppearance,
      darkLogoUrl: "https://pub-example.r2.dev/2026/12/dark-logo.webp",
    });
    const adminMeta = await generateBackofficeMetadata();
    expect(adminMeta.icons).toEqual({
      icon: [{ url: "https://pub-example.r2.dev/2026/12/dark-logo.webp" }],
      shortcut: ["https://pub-example.r2.dev/2026/12/dark-logo.webp"],
      apple: [{ url: "https://pub-example.r2.dev/2026/12/dark-logo.webp" }],
    });

    const expectedFallback = {
      icon: [
        { url: DEFAULT_FAVICON_ICO, sizes: "any" },
        { url: DEFAULT_FAVICON_PNG, type: "image/png", sizes: "512x512" },
      ],
      shortcut: [DEFAULT_FAVICON_ICO],
      apple: [{ url: DEFAULT_APPLE_ICON_PNG, type: "image/png", sizes: "180x180" }],
    };

    // 3. No dark logo uploaded (even when light logo exists) -> falls back to default Raven Black icon
    mocks.siteAppearance.mockResolvedValueOnce({ ...customAppearance, darkLogoUrl: null });
    const fallbackMeta = await generateSiteMetadata({ params: Promise.resolve({ locale: "en" }) });
    expect(fallbackMeta.icons).toEqual(expectedFallback);

    // 4. API unreachable -> falls back safely without throwing
    mocks.siteAppearance.mockRejectedValueOnce(new Error("API offline"));
    const offlineMeta = await generateBackofficeMetadata();
    expect(offlineMeta.icons).toEqual(expectedFallback);

    // 5. Rejects unsafe icon URLs
    expect(buildSiteIcons("javascript:alert(1)")).toEqual(expectedFallback);
    expect(buildSiteIcons("//evil.example/icon.png")).toEqual(expectedFallback);
  });
});
