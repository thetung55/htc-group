import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { getExternalVideo } from "@/lib/external-video";
import { VideoGallery } from "@/components/site/video-gallery";

describe("Homepage external video support", () => {
  it.each([
    "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    "https://youtu.be/M7lc1UVf-VE?si=123",
    "https://www.youtube.com/shorts/M7lc1UVf-VE",
  ])("supports YouTube URL %s", (url) => {
    expect(getExternalVideo(url)).toMatchObject({
      provider: "YouTube",
      embedUrl: "https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?autoplay=1&playsinline=1",
      thumbnailUrl: "https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg",
    });
  });

  it.each([
    "https://www.facebook.com/watch/?v=12345",
    "https://www.facebook.com/company/videos/12345/",
    "https://www.facebook.com/reel/12345/",
    "https://m.facebook.com/video.php?v=12345",
    "https://www.facebook.com/company/posts/pfbid123/",
  ])("opens Facebook video URL %s at the source", (url) => {
    expect(getExternalVideo(url)).toMatchObject({ provider: "Facebook", url, embedUrl: null });
  });

  it.each([
    "https://www.facebook.com/share/v/abc123/",
    "https://fb.watch/abc123/",
  ])("opens Facebook share URL %s at the source", (url) => {
    expect(getExternalVideo(url)).toMatchObject({ provider: "Facebook", embedUrl: null });
  });

  it.each([
    "https://youtube.com.evil.example/watch?v=M7lc1UVf-VE",
    "https://www.youtube.com/@company",
    "https://www.youtube.com/watch?v=bad",
    "https://www.facebook.com/company",
    "https://user@www.facebook.com/reel/12345",
    "https://www.facebook.com:8443/reel/12345",
    "javascript:alert(1)",
  ])("rejects unsupported URL %s", (url) => {
    expect(getExternalVideo(url)).toBeNull();
  });

  it("preserves uploaded playback, embeds YouTube on click and opens Facebook links at the source", () => {
    const { container } = render(<VideoGallery locale="en" videos={[
      { id: "file", title: "Uploaded", videoUrl: "/uploads/video.mp4", thumbnailUrl: null, sortOrder: 1 },
      { id: "yt", title: "YouTube", videoUrl: "https://youtu.be/M7lc1UVf-VE", thumbnailUrl: null, sortOrder: 2 },
      { id: "fb", title: "Facebook", videoUrl: "https://www.facebook.com/reel/12345/", thumbnailUrl: "/uploads/thumb.webp", sortOrder: 3 },
      { id: "share", title: "Shared", videoUrl: "https://fb.watch/abc123/", thumbnailUrl: null, sortOrder: 4 },
    ]} />);
    expect(container.querySelectorAll("iframe")).toHaveLength(0);
    expect(container.querySelectorAll("video")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Watch video Shared on Facebook (opens in a new tab)" })).toHaveAttribute("href", "https://fb.watch/abc123/");

    fireEvent.click(screen.getByRole("button", { name: "Watch video YouTube" }));
    expect(screen.getByTitle("YouTube")).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?autoplay=1&playsinline=1");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(container.querySelectorAll("iframe")).toHaveLength(0);

    const facebook = screen.getByRole("link", { name: "Watch video Facebook on Facebook (opens in a new tab)" });
    expect(facebook).toHaveAttribute("href", "https://www.facebook.com/reel/12345/");
    expect(facebook).toHaveAttribute("target", "_blank");
    expect(facebook).toHaveTextContent("Watch on Facebook");
    expect(container.querySelectorAll("iframe")).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Watch video Uploaded" }));
    expect(screen.getByRole("dialog").querySelector("video")).toHaveAttribute("src", "/uploads/video.mp4");
  });
});
