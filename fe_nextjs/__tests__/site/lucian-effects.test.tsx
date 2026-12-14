import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BackToTopRing, InteractiveButtonLink, OdometerNumber, PartnerLogoMarquee } from "@/components/site/effects";
import { BarAmbientBackdrop } from "@/components/site/bar-ambient-backdrop";
import { ReasonsFader, StatsCounter, Timeline } from "@/components/site/widgets";
import { ThemeSwitcher } from "@/components/site/theme-switcher";
import { ShareButtons } from "@/components/site/share-buttons";
import type { Partner } from "@/types/content";

function makePartner(idx: number): Partner {
  return {
    id: `p-${idx}`,
    name: `Partner ${idx}`,
    logoMediaId: `m-${idx}`,
    logoUrl: `/uploads/p${idx}.webp`,
    websiteUrl: `https://partner${idx}.example.com`,
    sortOrder: idx,
    isActive: true,
  };
}

describe("Lucian Labs lighting & smooth motion integration", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders #226 interactive grid-lit overlay and grid pulses inside BarAmbientBackdrop", () => {
    const { container } = render(
      <div className="site-theme">
        <BarAmbientBackdrop locale="vi" />
      </div>,
    );
    expect(container.querySelector(".bar-ambient-grid-lit")).not.toBeNull();
    expect(container.querySelectorAll(".bar-grid-pulse").length).toBeGreaterThanOrEqual(4);
  });

  it("invokes View Transitions API (#219) when available on ThemeSwitcher click", () => {
    const startViewTransition = vi.fn((cb: () => void) => {
      cb();
      return { ready: Promise.resolve() };
    });
    const animateMock = vi.fn();
    Object.defineProperty(document, "startViewTransition", {
      value: startViewTransition,
      configurable: true,
    });
    document.documentElement.animate = animateMock;

    const { container } = render(
      <div className="site-theme" data-theme="dark">
        <ThemeSwitcher initialTheme="dark" locale="vi" />
      </div>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Sáng" }));
    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(container.querySelector(".site-theme")).toHaveAttribute("data-theme", "light");

    delete (document as { startViewTransition?: unknown }).startViewTransition;
  });

  it("renders #426 OdometerNumber reels with accessible sr-only text inside StatsCounter", () => {
    const { container } = render(
      <StatsCounter
        stats={[
          { value: 500, label: "Dự án Bar" },
          { value: 15, label: "Năm kinh nghiệm" },
        ]}
        locale="vi"
      />,
    );

    expect(screen.getByText("500+")).toBeInTheDocument();
    expect(screen.getByText("15+")).toBeInTheDocument();
    expect(container.querySelectorAll(".odometer-reel").length).toBeGreaterThanOrEqual(5);

    const single = render(<OdometerNumber displayValue="70+" />);
    expect(single.getByText("70+")).toBeInTheDocument();
  });

  it("renders #213 ReasonsFader progress bar that pauses on hover and #370 Timeline milestones", () => {
    const reasons = [
      { title: "Tư vấn chuẩn gu", text: "Thiết kế tối ưu không gian Bar." },
      { title: "Ánh sáng DMX", text: "Đồng bộ ánh sáng sân khấu." },
    ];
    const { container } = render(<ReasonsFader reasons={reasons} />);
    const progressBar = container.querySelector(".reason-progress-bar");
    expect(progressBar).toHaveAttribute("data-paused", "false");

    fireEvent.mouseEnter(container.firstElementChild as HTMLElement);
    expect(container.querySelector(".reason-progress-bar")).toHaveAttribute("data-paused", "true");

    const timeline = render(
      <Timeline
        items={[
          { label: "Khảo sát", text: "Đo đạc mặt bằng" },
          { label: "Thi công", text: "Bàn giao đúng tiến độ" },
        ]}
        locale="vi"
      />,
    );
    fireEvent.click(timeline.getByRole("button", { name: "Thi công" }));
    expect(timeline.getByText("Bàn giao đúng tiến độ")).toBeInTheDocument();
  });

  it("switches PartnerLogoMarquee (#421) from static grid (<4) to edge-masked marquee (>=4) without duplicating accessible links", () => {
    const small = render(<PartnerLogoMarquee partners={[makePartner(1), makePartner(2)]} />);
    expect(small.container.querySelector(".partner-marquee")).toBeNull();
    expect(small.getAllByRole("link")).toHaveLength(2);
    small.unmount();

    const large = render(
      <PartnerLogoMarquee
        partners={[makePartner(1), makePartner(2), makePartner(3), makePartner(4)]}
      />,
    );
    expect(large.container.querySelector(".partner-marquee")).not.toBeNull();
    // Second duplicate list is aria-hidden="true" so accessible link count stays 4
    expect(large.getAllByRole("link")).toHaveLength(4);
  });

  it("renders #450 BackToTopRing, #211/#002 InteractiveButtonLink, and #008 ShareButtons copy gleam", async () => {
    const scrollToMock = vi.fn();
    window.scrollTo = scrollToMock;

    render(
      <>
        <BackToTopRing locale="vi" />
        <InteractiveButtonLink href="/lien-he/">Liên hệ ngay</InteractiveButtonLink>
        <ShareButtons url="https://ravenblack.vn/du-an/sky-bar/" title="Sky Bar" />
      </>,
    );

    const topBtn = screen.getByRole("button", { name: "Lên đầu trang" });
    fireEvent.click(topBtn);
    expect(scrollToMock).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));

    const cta = screen.getByRole("link", { name: "Liên hệ ngay" });
    expect(cta.className).toContain("site-cta-orbit");
    expect(cta.className).toContain("site-sheen");

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const copyBtn = screen.getByRole("button", { name: "Sao chép liên kết" });
    fireEvent.click(copyBtn);
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("https://ravenblack.vn/du-an/sky-bar/");
      expect(copyBtn.className).toContain("share-copy-gleam");
    });
  });
});
