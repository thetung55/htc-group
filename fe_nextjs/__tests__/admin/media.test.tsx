import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";
import MediaPage from "@/app/(backoffice)/admin/media/page";
import { mediaAdmin } from "@/services/content-admin.service";
import { useAuthStore } from "@/stores/auth-store";
import type { MediaItem } from "@/types/admin-content";

vi.mock("@/services/content-admin.service", () => ({ mediaAdmin: { list: vi.fn(), remove: vi.fn() } }));

const list = vi.mocked(mediaAdmin.list);
const remove = vi.mocked(mediaAdmin.remove);
const ok = { success: true, message: "", errorCode: null, errors: [] };
const files: MediaItem[] = ["a.jpg", "b.mp4", "c.png"].map((fileName, i) => ({
  id: `m-${i}`, fileName, url: `/uploads/${fileName}`, mimeType: fileName.endsWith("mp4") ? "video/mp4" : "image/jpeg",
  sizeBytes: 10, altText: null, createdDate: "2026-12-01T00:00:00Z",
}));

/** What axios throws for the API's "file is in use" answer. */
const inUse = () => new AxiosError("conflict", "ERR", undefined, undefined, {
  status: 409, statusText: "", headers: {}, config: { headers: new AxiosHeaders() },
  data: { success: false, data: null, message: "Tệp đang được sử dụng", errorCode: 2303, errors: [] },
});

function open(permissions = ["MEDIA.GETALL", "MEDIA.DELETE"]) {
  useAuthStore.getState().setAuth({ id: "u-1", userName: "admin", email: "admin@test.local", permissions }, "acc", "ref");
  render(<MediaPage />);
}

beforeEach(() => {
  vi.clearAllMocks();
  list.mockResolvedValue({
    ...ok, data: { items: files, totalCount: 3, pageIndex: 1, pageSize: 36, totalPages: 1, hasPreviousPage: false, hasNextPage: false },
  });
  remove.mockResolvedValue({ ...ok, data: null });
});

const accept = () => userEvent.click(within(screen.getByRole("dialog", { name: "Xác nhận" })).getByRole("button", { name: "Đồng ý" }));

describe("Admin media deletion", () => {
  it("deletes one file from its tile after confirmation", async () => {
    open();
    await userEvent.click(await screen.findByRole("button", { name: "Xóa a.jpg" }));
    expect(remove).not.toHaveBeenCalled();
    await accept();
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
    expect(remove).toHaveBeenCalledExactlyOnceWith("m-0", false);
  });

  it("deletes the ticked files and forces only those in use, after a second confirmation", async () => {
    remove.mockImplementation(async (id, force) => {
      if (id === "m-1" && !force) throw inUse();
      return { ...ok, data: null };
    });
    open();
    await userEvent.click(await screen.findByRole("checkbox", { name: "Chọn a.jpg" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Chọn b.mp4" }));
    await userEvent.click(screen.getByRole("button", { name: "Xóa 2 tệp" }));
    await accept();

    expect(await screen.findByText(/Tệp "b.mp4" đang được dùng/)).toBeInTheDocument();
    await accept();
    await waitFor(() => expect(remove.mock.calls).toEqual([["m-0", false], ["m-1", false], ["m-1", true]]));
    await waitFor(() => expect(screen.queryByRole("button", { name: /^Xóa \d tệp$/ })).not.toBeInTheDocument());
  });

  it("keeps a file in use when the second confirmation is refused", async () => {
    remove.mockRejectedValue(inUse());
    open();
    await userEvent.click(await screen.findByRole("button", { name: "Xóa c.png" }));
    await accept();
    await screen.findByText(/đang được dùng/);
    await userEvent.click(screen.getByRole("button", { name: "Hủy" }));
    expect(remove).toHaveBeenCalledExactlyOnceWith("m-2", false);
    expect(list).toHaveBeenCalledTimes(1);
  });

  it("continues after a failure and keeps the failed file ticked", async () => {
    remove.mockImplementation(async (id) => {
      if (id === "m-0") throw new AxiosError("network");
      return { ...ok, data: null };
    });
    open();
    await userEvent.click(await screen.findByRole("checkbox", { name: "Chọn cả trang" }));
    await userEvent.click(screen.getByRole("button", { name: "Xóa 3 tệp" }));
    await accept();
    expect(await screen.findByRole("button", { name: "Xóa 1 tệp" })).toBeInTheDocument();
    expect(remove).toHaveBeenCalledTimes(3);
    expect(screen.getByRole("checkbox", { name: "Chọn a.jpg" })).toBeChecked();
  });

  it("shows the previous page after deleting everything on the last one", async () => {
    list.mockImplementation(async (p) => ({
      ...ok, data: { items: p.page === 2 ? [files[2]] : files.slice(0, 2), totalCount: 3, pageIndex: p.page ?? 1, pageSize: 36, totalPages: 2, hasPreviousPage: false, hasNextPage: false },
    }));
    open();
    await userEvent.click(await screen.findByRole("button", { name: "2" }));
    await userEvent.click(await screen.findByRole("button", { name: "Xóa c.png" }));
    await accept();
    expect(await screen.findByTitle("a.jpg")).toBeInTheDocument();
    expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }));
  });

  it("hides every delete control without the permission", async () => {
    open(["MEDIA.GETALL"]);
    await screen.findByTitle("a.jpg");
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Xóa/ })).not.toBeInTheDocument();
  });
});
