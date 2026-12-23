import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FacebookPostsPage from "@/app/(backoffice)/admin/facebook-posts/page";
import { facebookImportAdmin } from "@/services/content-admin.service";
import { useAuthStore } from "@/stores/auth-store";
import type { FacebookPostImport } from "@/types/admin-content";

vi.mock("@/services/content-admin.service", () => ({ facebookImportAdmin: { list: vi.fn(), retry: vi.fn() } }));

const list = vi.mocked(facebookImportAdmin.list);
const retry = vi.mocked(facebookImportAdmin.retry);
const ok = { success: true, message: "", errorCode: null, errors: [] };

const failing: FacebookPostImport = {
  id: "i-1", facebookPostId: "111_222", importStatus: "Pending", receivedAt: "2026-12-20T01:00:00Z", failedAttempts: 1,
  nextAttemptAt: "2026-12-20T01:05:00Z", lastError: "Facebook Graph API error 400: code 190, expired", completedAt: null, postId: null, postTitle: null,
};
const done: FacebookPostImport = {
  ...failing, id: "i-2", facebookPostId: "111_333", importStatus: "Completed", lastError: null, nextAttemptAt: null, postId: "p-1", postTitle: "Khai trương",
};

function login(permissions: string[]) {
  useAuthStore.getState().setAuth({ id: "u-1", userName: "admin", email: "admin@test.local", permissions }, "acc", "ref");
}

beforeEach(() => {
  vi.clearAllMocks();
  list.mockResolvedValue({
    ...ok,
    data: { items: [failing, done], totalCount: 2, pageIndex: 1, pageSize: 20, totalPages: 1, hasPreviousPage: false, hasNextPage: false },
  });
  retry.mockResolvedValue({ ...ok, data: null });
});

describe("Admin Facebook posts page", () => {
  it("shows the token warning, links created news and retries an unfinished import", async () => {
    login(["FACEBOOKPOSTIMPORTS.GETALL", "FACEBOOKPOSTIMPORTS.RETRY", "POSTS.GETALL", "POSTS.GETBYID", "POSTS.UPDATE"]);
    render(<FacebookPostsPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Page Access Token");
    expect(screen.getByRole("link", { name: "Danh sách bài viết" })).toHaveAttribute("href", expect.stringMatching(/^\/admin\/posts\/?$/));
    expect(screen.getByRole("link", { name: "Bài từ Facebook" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Khai trương" })).toHaveAttribute("href", expect.stringMatching(/^\/admin\/posts\/p-1\/view\/?$/));

    // Only the unfinished import can be retried.
    await userEvent.click(screen.getByRole("button", { name: "Thử lại ngay" }));
    expect(retry).toHaveBeenCalledExactlyOnceWith("i-1");
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  });

  it("filters by error and by status", async () => {
    login(["FACEBOOKPOSTIMPORTS.GETALL"]);
    render(<FacebookPostsPage />);
    await screen.findByText("Khai trương");
    expect(screen.queryByRole("link", { name: "Danh sách bài viết" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Thử lại ngay" })).not.toBeInTheDocument();

    const filterBy = async (status: string) => {
      await userEvent.selectOptions(screen.getByLabelText("Trạng thái"), status);
      await userEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
    };
    await userEvent.click(screen.getByRole("button", { name: "Lọc nâng cao" }));
    await filterBy("errors");
    await waitFor(() => expect(list).toHaveBeenLastCalledWith({ onlyErrors: true, page: 1, pageSize: 20 }));
    await filterBy("Failed");
    await waitFor(() => expect(list).toHaveBeenLastCalledWith({ importStatus: "Failed", page: 1, pageSize: 20 }));
  });
});
