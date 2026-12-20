import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import VideosPage from "@/app/(backoffice)/admin/videos/page";
import { videoAdmin } from "@/services/content-admin.service";
import { useAuthStore } from "@/stores/auth-store";
import type { AdminVideo } from "@/types/admin-content";

vi.mock("@/services/content-admin.service", () => ({
  videoAdmin: { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
  translationAdmin: { preview: vi.fn() },
}));
vi.mock("@/components/admin/media-picker", () => ({
  MediaField: ({ label }: { label?: string }) => <span>{label}</span>,
}));

const ok = <T,>(data: T) => ({ success: true, data, message: "", errorCode: null, errors: [] });
const oldVideo: AdminVideo = {
  id: "old", title: "Uploaded video", videoMediaId: "media-1", videoUrl: "/uploads/video.mp4",
  thumbnailMediaId: null, thumbnailUrl: null, sortOrder: 1, isActive: true,
};

describe("Admin homepage videos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().setAuth({ id: "admin", userName: "admin", email: "admin@test.local", permissions: ["VIDEOS.GETALL", "VIDEOS.CREATE", "VIDEOS.UPDATE"] }, "token", "refresh");
    vi.mocked(videoAdmin.list).mockResolvedValue(ok([oldVideo]));
    vi.mocked(videoAdmin.create).mockResolvedValue(ok({ id: "new" }));
    vi.mocked(videoAdmin.update).mockResolvedValue(ok(undefined));
  });

  it("creates a linked video and validates the URL before submitting", async () => {
    render(<VideosPage />);
    fireEvent.click(screen.getByRole("button", { name: "Thêm video" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/^Tiêu đề\s*\*?$/), { target: { value: "YouTube sample" } });
    fireEvent.change(within(dialog).getByLabelText(/^Nguồn video/), { target: { value: "link" } });
    const link = within(dialog).getByLabelText(/^Liên kết video/);
    fireEvent.change(link, { target: { value: "https://example.com/video" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Lưu" }));
    expect(videoAdmin.create).not.toHaveBeenCalled();
    expect(within(dialog).getByText(/liên kết video YouTube hoặc Facebook hợp lệ/i)).toBeInTheDocument();

    fireEvent.change(link, { target: { value: "https://youtu.be/M7lc1UVf-VE" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(videoAdmin.create).toHaveBeenCalledWith(expect.objectContaining({ videoMediaId: null, externalUrl: "https://youtu.be/M7lc1UVf-VE" })));
  });

  it("can switch an uploaded video to a Facebook link", async () => {
    render(<VideosPage />);
    await screen.findByText(oldVideo.title);
    fireEvent.click(screen.getByRole("button", { name: "Sửa" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByLabelText(/^Nguồn video/)).toHaveValue("file");
    fireEvent.change(within(dialog).getByLabelText(/^Nguồn video/), { target: { value: "link" } });
    fireEvent.change(within(dialog).getByLabelText(/^Liên kết video/), { target: { value: "https://www.facebook.com/reel/12345/" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(videoAdmin.update).toHaveBeenCalledWith(oldVideo.id, expect.objectContaining({ videoMediaId: null, externalUrl: "https://www.facebook.com/reel/12345/" })));
  });
});
