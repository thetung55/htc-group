import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import {
  buildAppearanceStyle,
  DEFAULT_SITE_APPEARANCE,
  hexToRgbChannels,
  SITE_THEME_PRESETS,
} from "@/lib/site-theme";
import { classifyProjectGroup, splitHomeProjects } from "@/lib/project-groups";
import { BannerSlider } from "@/components/site/banner-slider";
import { ProjectsShowcase } from "@/components/site/projects-showcase";
import { BarAmbientBackdrop } from "@/components/site/bar-ambient-backdrop";
import type { ProjectListItem } from "@/types/content";

function makeProject(overrides: Partial<ProjectListItem> & { id: string; title: string; slug: string }): ProjectListItem {
  return {
    kind: "Project",
    excerpt: null,
    coverUrl: "/uploads/sample.webp",
    projectTypeId: null,
    projectType: null,
    areaSqm: 200,
    isSticky: false,
    viewCount: 10,
    publishedAt: "2026-12-01T00:00:00Z",
    updatedDate: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

describe("Bar & Beer Garden public site redesign", () => {
  it("defaults dark primary color to #00cdff and exposes RGB CSS variables for configurable bar lighting", () => {
    expect(DEFAULT_SITE_APPEARANCE.darkPrimaryColor).toBe("#00cdff");
    expect(hexToRgbChannels("#00cdff")).toBe("0 205 255");
    expect(SITE_THEME_PRESETS.some((p) => p.darkPrimaryColor === "#00cdff")).toBe(true);

    const style = buildAppearanceStyle(DEFAULT_SITE_APPEARANCE) as Record<string, string>;
    expect(style["--cfg-dark-primary"]).toBe("#00cdff");
    expect(style["--cfg-dark-primary-rgb"]).toBe("0 205 255");
    expect(style["--cfg-light-primary"]).toBe("#0098c7");
    expect(style["--cfg-light-primary-rgb"]).toBe("0 152 199");

    const customStyle = buildAppearanceStyle({
      ...DEFAULT_SITE_APPEARANCE,
      darkPrimaryColor: "#ff5500",
    }) as Record<string, string>;
    expect(customStyle["--cfg-dark-primary"]).toBe("#ff5500");
    expect(customStyle["--cfg-dark-primary-rgb"]).toBe("255 85 0");
  });

  it("renders running marquee ticker on BannerSlider (VI and EN) with accessible pause/play toggle", () => {
    const { container, rerender } = render(
      <BannerSlider
        locale="vi"
        banners={[
          { id: "b1", title: "Sky Bar Panorama", imageUrl: "/uploads/bar-1.webp", linkUrl: "/du-an/", sortOrder: 1 },
          { id: "b2", title: "Beer Garden Riverside", imageUrl: "/uploads/beer-1.webp", linkUrl: null, sortOrder: 2 },
        ]}
      />,
    );

    expect(screen.getAllByText(/THIẾT KẾ & THI CÔNG KHÔNG GIAN QUÁN BAR/i)).toHaveLength(2);
    expect(screen.getAllByText(/BEER GARDEN & CLUB HIỆN ĐẠI/i)).toHaveLength(2);

    const marqueeBox = container.querySelector(".site-marquee");
    expect(marqueeBox).toHaveAttribute("data-paused", "false");

    const toggleBtn = screen.getByRole("button", { name: /Tạm dừng chữ chạy/i });
    fireEvent.click(toggleBtn);
    expect(marqueeBox).toHaveAttribute("data-paused", "true");
    expect(screen.getByRole("button", { name: /Tiếp tục chữ chạy/i })).toHaveAttribute("aria-pressed", "true");

    rerender(
      <BannerSlider
        locale="en"
        banners={[
          { id: "b1", title: "Sky Bar Panorama", imageUrl: "/uploads/bar-1.webp", linkUrl: "/du-an/", sortOrder: 1 },
        ]}
      />,
    );
    expect(screen.getAllByText(/BAR & NIGHTCLUB SPATIAL ARCHITECTURE/i)).toHaveLength(2);
  });

  it("splits projects into Bar & Nightlife (Row 1) and Beer Garden & Party (Row 2) with keyword fallback and deduplication", () => {
    const items: ProjectListItem[] = [
      makeProject({ id: "1", title: "Apollo Sky Bar", slug: "apollo-sky-bar", projectType: { id: "t1", name: "Sky Bar", slug: "sky-bar" } }),
      makeProject({ id: "2", title: "Oasis Beer Garden", slug: "oasis-beer-garden", projectType: { id: "t2", name: "Beer Garden", slug: "beer-garden" } }),
      makeProject({ id: "3", title: "Velvet Lounge", slug: "velvet-lounge", projectType: { id: "t3", name: "Lounge", slug: "lounge" } }),
      makeProject({ id: "4", title: "Vườn Bia Phố Cổ", slug: "vuon-bia-pho-co" }),
      makeProject({ id: "5", title: "Tiệc cưới Hoàng Gia", slug: "tiec-cuoi-hoang-gia", projectType: { id: "t5", name: "Hội trường tiệc cưới", slug: "hoi-truong-tiec-cuoi" } }),
      makeProject({ id: "1", title: "Apollo Sky Bar duplicate", slug: "apollo-sky-bar" }),
    ];

    expect(classifyProjectGroup(items[0])).toBe("bar");
    expect(classifyProjectGroup(items[1])).toBe("beer-garden");
    expect(classifyProjectGroup(items[3])).toBe("beer-garden");

    const grouped = splitHomeProjects(items);
    expect(grouped.bar.map((p) => p.id)).toEqual(["1", "3"]);
    expect(grouped.beerGarden.map((p) => p.id)).toEqual(["2", "4", "5"]);
  });

  it("renders ProjectsShowcase with two horizontal rows (Bar & Beer Garden) and filter links", () => {
    const barProjects = [
      makeProject({ id: "b1", title: "Neon Bar Club", slug: "neon-bar-club", projectType: { id: "t-bar", name: "Bar", slug: "bar" } }),
    ];
    const beerGardenProjects = [
      makeProject({ id: "g1", title: "River Beer Garden", slug: "river-beer-garden", projectType: { id: "t-beer", name: "Beer Garden", slug: "beer-garden" } }),
    ];

    render(<ProjectsShowcase barProjects={barProjects} beerGardenProjects={beerGardenProjects} locale="vi" />);

    const barRow = screen.getByTestId("projects-row-bar");
    const beerRow = screen.getByTestId("projects-row-beer-garden");

    expect(within(barRow).getByText("Neon Bar Club")).toBeInTheDocument();
    expect(within(barRow).queryByText("River Beer Garden")).not.toBeInTheDocument();
    expect(within(barRow).getByRole("link", { name: /Xem dự án Bar/i }).getAttribute("href")).toMatch(/^\/du-an\/?\?type=bar$/);

    expect(within(beerRow).getByText("River Beer Garden")).toBeInTheDocument();
    expect(within(beerRow).queryByText("Neon Bar Club")).not.toBeInTheDocument();
    expect(within(beerRow).getByRole("link", { name: /Xem dự án Beer Garden/i }).getAttribute("href")).toMatch(
      /^\/du-an\/?\?type=beer-garden$/,
    );

    expect(screen.getByRole("link", { name: "Xem tất cả" }).getAttribute("href")).toMatch(/^\/du-an\/?$/);
  });

  it("renders non-blocking BarAmbientBackdrop and toggles lighting motion state", () => {
    render(<BarAmbientBackdrop locale="vi" />);

    const backdrop = screen.getByTestId("bar-ambient-backdrop");
    expect(backdrop).toHaveAttribute("aria-hidden", "true");
    expect(backdrop).toHaveAttribute("data-lighting-paused", "false");

    const toggle = screen.getByRole("button", { name: /Tạm dừng hiệu ứng ánh sáng không gian Bar/i });
    expect(toggle).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(toggle);
    expect(backdrop).toHaveAttribute("data-lighting-paused", "true");
    expect(screen.getByRole("button", { name: /Bật hiệu ứng ánh sáng không gian Bar/i })).toHaveAttribute("aria-pressed", "false");
  });
});
