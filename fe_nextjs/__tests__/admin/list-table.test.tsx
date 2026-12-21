import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ListTable, applyListState, toQuery, useListState, type Column, type ListState } from "@/components/admin/list-table";
import PostsPage from "@/app/(backoffice)/admin/posts/page";
import PartnersPage from "@/app/(backoffice)/admin/partners/page";
import DownloadsPage from "@/app/(backoffice)/admin/downloads/page";
import { categoryAdmin, downloadAdmin, partnerAdmin, postAdmin } from "@/services/content-admin.service";
import { useAuthStore } from "@/stores/auth-store";
import type { AdminPostListItem } from "@/types/admin-content";

vi.mock("@/services/content-admin.service", () => ({
  postAdmin: { list: vi.fn(), remove: vi.fn() },
  partnerAdmin: { list: vi.fn(), remove: vi.fn() },
  downloadAdmin: { list: vi.fn(), remove: vi.fn() },
  categoryAdmin: vi.fn(),
}));

interface Row { id: string; name: string; count: number | null; active: boolean }

const columns: Column<Row>[] = [
  { key: "name", header: "Tên", cell: (r) => r.name, sortValue: (r) => r.name, filters: [{ key: "name", label: "Tên", type: "text", value: (r) => r.name }] },
  { key: "count", header: "Số lượng", cell: (r) => r.count ?? "—", sortValue: (r) => r.count, filters: [{ key: "count", label: "Số lượng", type: "number", value: (r) => r.count }] },
  {
    key: "active", header: "Bật", cell: (r) => String(r.active),
    filters: [{ key: "active", label: "Bật", type: "select", value: (r) => r.active, options: [{ value: "true", label: "Có" }, { value: "false", label: "Không" }] }],
  },
];
const rows: Row[] = [
  { id: "1", name: "Đèn sân khấu", count: 5, active: true },
  { id: "2", name: "Âm thanh", count: null, active: false },
  { id: "3", name: "Bàn điều khiển", count: 12, active: true },
];
const base: ListState = { keyword: "", filters: {}, sortBy: "", sortDescending: false, page: 1 };
const names = (state: Partial<ListState>) => applyListState(rows, columns, { ...base, ...state }).map((r) => r.id);
const ok = { success: true, message: "", errorCode: null, errors: [] };

function login(permissions: string[]) {
  useAuthStore.getState().setAuth({ id: "u-1", userName: "admin", email: "admin@test.local", permissions }, "acc", "ref");
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(categoryAdmin).mockReturnValue({ list: async () => ({ ...ok, data: [] }) } as unknown as ReturnType<typeof categoryAdmin>);
});

describe("list state", () => {
  it("searches without accents, filters each column and keeps empty values last when sorting", () => {
    expect(names({ keyword: "den san" })).toEqual(["1"]);
    expect(names({ filters: { countFrom: "6" } })).toEqual(["3"]);
    expect(names({ filters: { countTo: "6" } })).toEqual(["1"]);
    expect(names({ filters: { active: "false" } })).toEqual(["2"]);
    expect(names({ sortBy: "count" })).toEqual(["1", "3", "2"]);
    expect(names({ sortBy: "count", sortDescending: true })).toEqual(["3", "1", "2"]);
    expect(names({ sortBy: "name" })).toEqual(["2", "3", "1"]);
  });

  it("sends whole local days and only the parameters in use", () => {
    expect(toQuery({ ...base, filters: { publishedFrom: "2026-12-01", publishedTo: "2026-12-02" } })).toEqual({
      page: 1, pageSize: 20,
      publishedFrom: new Date(2026, 11, 1).toISOString(),
      publishedTo: new Date(2026, 11, 2, 23, 59, 59, 999).toISOString(),
    });
    expect(toQuery({ ...base, keyword: "a", sortBy: "Title", page: 3 }))
      .toEqual({ keyword: "a", sortBy: "Title", sortDescending: false, page: 3, pageSize: 20 });
  });
});

describe("ListTable", () => {
  const onOpen = vi.fn();
  const onAction = vi.fn();
  function Table() {
    const list = useListState({ syncUrl: false });
    return <ListTable list={list} columns={columns} data={rows} loading={false} empty="Trống" onOpen={onOpen}
      actions={(r) => <button type="button" onClick={() => onAction(r.id)}>Sửa</button>} />;
  }
  const shown = () => screen.getAllByRole("row").slice(1).map((r) => within(r).getAllByRole("cell")[0].textContent);

  it("opens a row on click, but not when its own buttons are used", async () => {
    render(<Table />);
    await userEvent.click(screen.getByText("Âm thanh"));
    expect(onOpen).toHaveBeenCalledExactlyOnceWith(rows[1]);
    await userEvent.click(screen.getAllByRole("button", { name: "Sửa" })[0]);
    expect(onAction).toHaveBeenCalledExactlyOnceWith("1");
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("cycles the sort of a header: ascending, descending, default order", async () => {
    render(<Table />);
    const header = screen.getByRole("button", { name: "Số lượng" });
    await userEvent.click(header);
    expect(shown()).toEqual(["Đèn sân khấu", "Bàn điều khiển", "Âm thanh"]);
    expect(screen.getByRole("columnheader", { name: "Số lượng" })).toHaveAttribute("aria-sort", "ascending");
    await userEvent.click(header);
    expect(shown()).toEqual(["Bàn điều khiển", "Đèn sân khấu", "Âm thanh"]);
    await userEvent.click(header);
    expect(shown()).toEqual(rows.map((r) => r.name));
  });

  it("applies the filter panel at once, shows chips and removes one condition", async () => {
    render(<Table />);
    await userEvent.click(screen.getByRole("button", { name: "Lọc nâng cao" }));
    await userEvent.selectOptions(screen.getByLabelText("Bật"), "true");
    await userEvent.type(screen.getByLabelText("Số lượng từ"), "6");
    expect(shown()).toHaveLength(3); // not applied yet
    await userEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
    expect(shown()).toEqual(["Bàn điều khiển"]);
    expect(screen.getByRole("button", { name: "Lọc nâng cao (2)" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Bỏ lọc Số lượng" }));
    expect(shown()).toEqual(["Đèn sân khấu", "Bàn điều khiển"]);
    await userEvent.click(screen.getByRole("button", { name: "Xóa lọc" }));
    expect(shown()).toHaveLength(3);
  });
});

describe("Admin lists", () => {
  const post = {
    id: "p-1", title: "Khai trương", slug: "khai-truong", type: "News", excerpt: null, coverUrl: null, isSticky: false, viewCount: 3,
    publishStatus: "Draft", publishedAt: null, updatedDate: null, categories: [],
  } as AdminPostListItem;
  const page = <T,>(items: T[], totalPages = 1) => ({
    ...ok, data: { items, totalCount: items.length, pageIndex: 1, pageSize: 20, totalPages, hasPreviousPage: false, hasNextPage: false },
  });

  it("posts link to the detail page and send sorting and column filters to the API", async () => {
    login(["POSTS.GETALL", "POSTS.GETBYID"]);
    vi.mocked(postAdmin.list).mockResolvedValue(page([post]));
    render(<PostsPage />);
    expect(await screen.findByRole("link", { name: "Khai trương" })).toHaveAttribute("href", expect.stringMatching(/^\/admin\/posts\/p-1\/view\/?$/));
    expect(screen.queryByRole("link", { name: "Sửa" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Lượt xem" }));
    await userEvent.click(screen.getByRole("button", { name: "Lọc nâng cao" }));
    await userEvent.type(screen.getByLabelText("Tiêu đề"), "khai");
    await userEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
    await waitFor(() => expect(postAdmin.list).toHaveBeenLastCalledWith(
      { title: "khai", sortBy: "ViewCount", sortDescending: false, page: 1, pageSize: 20 }));
  });

  it("download size is filtered in MB but sent in bytes", async () => {
    login(["DOWNLOADFILES.GETALL"]);
    vi.mocked(downloadAdmin.list).mockResolvedValue(page([]));
    render(<DownloadsPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Lọc nâng cao" }));
    await userEvent.type(screen.getByLabelText("Dung lượng (MB) từ"), "1.5");
    await userEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
    await waitFor(() => expect(downloadAdmin.list).toHaveBeenLastCalledWith(expect.objectContaining({ sizeFrom: 1572864 })));
    expect(vi.mocked(downloadAdmin.list).mock.lastCall![0]).not.toHaveProperty("sizeMbFrom");
  });

  it("a home-page item opens in a drawer that Escape closes and 'Sửa' turns into the edit dialog", async () => {
    login(["PARTNERS.GETALL", "PARTNERS.UPDATE"]);
    vi.mocked(partnerAdmin.list).mockResolvedValue({
      ...ok, data: [{ id: "x-1", name: "Sky Bar", logoMediaId: null, logoUrl: null, websiteUrl: "https://example.com/", sortOrder: 1, isActive: false }],
    });
    render(<PartnersPage />);
    await userEvent.click(await screen.findByText("Sky Bar"));
    const drawer = screen.getByRole("dialog", { name: "Sky Bar" });
    expect(within(drawer).getByText("Chưa có ảnh")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await userEvent.click(screen.getByText("Sky Bar"));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Sửa" }));
    expect(screen.getByRole("dialog", { name: "Sửa đối tác" })).toBeInTheDocument();
  });
});
