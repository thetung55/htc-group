import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { nav, resetNavigation } from "../helpers/next-navigation";
import ViewPostPage from "@/app/(backoffice)/admin/posts/[id]/view/page";
import ViewProjectPage from "@/app/(backoffice)/admin/projects/[id]/view/page";
import ViewDownloadPage from "@/app/(backoffice)/admin/downloads/[id]/view/page";
import ViewUserPage from "@/app/(backoffice)/admin/users/[id]/view/page";
import ViewRolePage from "@/app/(backoffice)/admin/roles/[id]/view/page";
import UsersPage from "@/app/(backoffice)/admin/users/page";
import RolesPage from "@/app/(backoffice)/admin/roles/page";
import ContactsPage from "@/app/(backoffice)/admin/contacts/page";
import CategoriesPage from "@/app/(backoffice)/admin/categories/page";
import { categoryAdmin, contactAdmin, downloadAdmin, postAdmin, projectAdmin } from "@/services/content-admin.service";
import { permissionService, roleService } from "@/services/role.service";
import { userService } from "@/services/user.service";
import { useAuthStore } from "@/stores/auth-store";
import type { AdminCategory, AdminDownloadFile, AdminPostDetail, AdminProjectDetail, ContactMessage } from "@/types/admin-content";
import type { Role } from "@/types/role";
import type { User } from "@/types/user";

vi.mock("next/navigation", async () => ({
  ...(await import("../helpers/next-navigation")).navigationMock,
  useParams: () => ({ id: "x-1" }),
}));
vi.mock("@/services/content-admin.service", () => ({
  postAdmin: { getById: vi.fn() },
  projectAdmin: { getById: vi.fn() },
  downloadAdmin: { getById: vi.fn() },
  contactAdmin: { list: vi.fn(), getById: vi.fn(), setStatus: vi.fn() },
  categoryAdmin: vi.fn(),
}));
vi.mock("@/services/user.service", () => ({ userService: { getAll: vi.fn(), getById: vi.fn(), getRoles: vi.fn(), delete: vi.fn() } }));
vi.mock("@/services/role.service", () => ({
  roleService: { getAll: vi.fn(), getById: vi.fn(), delete: vi.fn() },
  permissionService: { getAll: vi.fn() },
}));

const ok = <T,>(data: T) => ({ success: true, message: "", errorCode: null, errors: [], data });
const page = <T,>(items: T[], totalPages = 1) =>
  ok({ items, totalCount: items.length, pageIndex: 1, pageSize: 20, totalPages, hasPreviousPage: false, hasNextPage: false });
const login = (...permissions: string[]) =>
  useAuthStore.getState().setAuth({ id: "me", userName: "admin", email: "admin@test.local", permissions }, "acc", "ref");
/** Value shown next to a label of a detail list. */
const valueOf = (label: string) => screen.getByText(label, { selector: "dt" }).nextElementSibling;
const editLink = () => screen.queryByRole("link", { name: "Sửa" });

const article = {
  id: "x-1", titleEn: "English title", slug: "bai-1", excerpt: "Tóm tắt", excerptEn: "Summary", contentHtml: "<p>Nội dung VI</p>", contentHtmlEn: "<p>Content EN</p>",
  coverMediaId: null, coverUrl: null, isSticky: true, viewCount: 1234, publishStatus: "Published", publishedAt: "2026-12-01T00:00:00Z",
  createdDate: "2026-11-01T00:00:00Z", updatedDate: null, seoTitle: "SEO VI", seoTitleEn: "SEO EN", seoDescription: null, seoDescriptionEn: null,
};
const role = (patch: Partial<Role>): Role =>
  ({ id: "x-1", name: "Biên tập", description: "Viết bài", permissionIds: ["p-1"], permissionCount: 1, userCount: 2, isLocked: false, status: "Active", ...patch });
const user: User = {
  id: "x-1", userName: "an.nguyen", email: "an@test.local", fullName: "Nguyễn An", phoneNumber: "0901", gender: "Female", dateOfBirth: "1990-02-03T00:00:00Z",
  address: "Hà Nội", roleIds: ["r-1"], status: "Active",
};

beforeEach(() => {
  vi.resetAllMocks();
  resetNavigation();
  window.history.replaceState(null, "", "/");
});

describe("Detail pages", () => {
  it("shows a post in both languages with its properties and SEO", async () => {
    login("POSTS.GETBYID", "POSTS.UPDATE");
    vi.mocked(postAdmin.getById).mockResolvedValue(
      ok({ ...article, title: "Bài một", type: "News", categories: [{ id: "c", name: "Tin công ty", slug: "tin" }] } as AdminPostDetail));
    render(<ViewPostPage />);
    expect(await screen.findByRole("heading", { name: "Bài một" })).toBeInTheDocument();
    for (const text of ["Nội dung VI", "Content EN", "Tóm tắt", "Summary", "SEO VI", "SEO EN"]) expect(screen.getByText(text)).toBeInTheDocument();
    expect(valueOf("Danh mục")).toHaveTextContent("Tin công ty");
    expect(valueOf("Lượt xem")).toHaveTextContent("1.234");
    expect(valueOf("Mô tả SEO")).toHaveTextContent("—");
    expect(editLink()).toHaveAttribute("href", expect.stringMatching(/^\/admin\/posts\/x-1\/?$/));
    expect(screen.getByRole("link", { name: "Xem trên web" })).toHaveAttribute("href", "/bai-1/");
  });

  it("shows a draft project without public link, and without 'Sửa' for a viewer", async () => {
    login("PROJECTS.GETBYID");
    vi.mocked(projectAdmin.getById).mockResolvedValue(ok({
      ...article, title: "Dự án một", kind: "Design", publishStatus: "Draft", projectTypeId: "t", projectType: { id: "t", name: "Bar", slug: "bar" }, areaSqm: 250,
    } as AdminProjectDetail));
    render(<ViewProjectPage />);
    expect(await screen.findByRole("heading", { name: "Dự án một" })).toBeInTheDocument();
    expect(valueOf("Loại dự án")).toHaveTextContent("Bar");
    expect(valueOf("Diện tích")).toHaveTextContent("250");
    expect(editLink()).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Xem trên web" })).not.toBeInTheDocument();
  });

  it("shows a download whose file was removed", async () => {
    login("DOWNLOADFILES.GETBYID");
    vi.mocked(downloadAdmin.getById).mockResolvedValue(ok({
      id: "x-1", title: "Catalogue", slug: "catalogue", coverMediaId: null, coverUrl: null, fileMediaId: null, externalUrl: null, fileUrl: null, fileType: "Pdf",
      fileSizeBytes: null, downloadCount: 5, sortOrder: 1, publishStatus: "Draft", publishedAt: null, categories: [], createdDate: "2026-11-01T00:00:00Z", updatedDate: null,
    } as AdminDownloadFile));
    render(<ViewDownloadPage />);
    expect(await screen.findByRole("heading", { name: "Catalogue" })).toBeInTheDocument();
    expect(valueOf("Nguồn tệp")).toHaveTextContent("Chưa có tệp");
    expect(valueOf("Loại tệp")).toHaveTextContent("PDF");
  });

  it("shows a user with role names", async () => {
    login("USERS.GETBYID", "USERS.GETROLES", "USERS.UPDATE");
    vi.mocked(userService.getById).mockResolvedValue(ok(user));
    vi.mocked(userService.getRoles).mockResolvedValue(ok([role({ id: "r-1" }), role({ id: "r-2", name: "Vai trò khác" })]));
    render(<ViewUserPage />);
    expect(await screen.findByRole("heading", { name: "Nguyễn An" })).toBeInTheDocument();
    expect(valueOf("Giới tính")).toHaveTextContent("Nữ");
    expect(valueOf("Ngày sinh")).toHaveTextContent("03/02/1990");
    expect(await screen.findByText("Biên tập")).toBeInTheDocument();
    expect(screen.queryByText("Vai trò khác")).not.toBeInTheDocument();
    expect(editLink()).toHaveAttribute("href", expect.stringMatching(/^\/admin\/users\/x-1\/edit\/?$/));
  });

  it("shows the permissions of a role read-only and never offers to edit the system role", async () => {
    login("ROLES.GETBYID", "ROLES.UPDATE", "PERMISSIONS.GETALL");
    vi.mocked(roleService.getById).mockResolvedValue(ok(role({ isLocked: true })));
    vi.mocked(permissionService.getAll).mockResolvedValue(ok([{
      module: "Posts", name: "Bài viết", group: "Nội dung", permissions: [{ id: "p-1", code: "POSTS.GETALL", action: "GetAll", name: "Xem danh sách", dependsOn: [] }],
    }]));
    render(<ViewRolePage />);
    expect(await screen.findByRole("checkbox", { name: "Bài viết: Xem danh sách" })).toBeChecked();
    screen.getAllByRole("checkbox").forEach((c) => expect(c).toBeDisabled());
    expect(editLink()).not.toBeInTheDocument();
  });

  it("reports a load error and refuses users without the permission", async () => {
    login("POSTS.GETBYID");
    vi.mocked(postAdmin.getById).mockResolvedValue({ ...ok(null as unknown as AdminPostDetail), success: false, message: "Không tìm thấy bài viết" });
    const { unmount } = render(<ViewPostPage />);
    expect(await screen.findByText("Không tìm thấy bài viết")).toBeInTheDocument();
    unmount();
    login();
    render(<ViewPostPage />);
    expect(screen.getByText("Bạn không có quyền truy cập mục này.")).toBeInTheDocument();
    expect(postAdmin.getById).toHaveBeenCalledTimes(1);
  });
});

describe("Lists: URL, users, roles, contacts, categories", () => {
  it("restores filters, sorting and page from the URL and writes changes back", async () => {
    login("USERS.GETALL", "USERS.GETROLES");
    resetNavigation("roleId=r-1&sort=Email&dir=desc&page=2", "/admin/users/");
    vi.mocked(userService.getAll).mockResolvedValue(page([user], 3));
    vi.mocked(userService.getRoles).mockResolvedValue(ok([role({ id: "r-1" })]));
    render(<UsersPage />);
    await screen.findByText("an.nguyen");
    expect(userService.getAll).toHaveBeenLastCalledWith({ roleId: "r-1", sortBy: "Email", sortDescending: true, page: 2, pageSize: 20 });
    await userEvent.click(await screen.findByRole("button", { name: "Bỏ lọc Vai trò" }));
    await waitFor(() => expect(userService.getAll).toHaveBeenLastCalledWith({ sortBy: "Email", sortDescending: true, page: 1, pageSize: 20 }));
    expect(nav.pathname + window.location.search).toBe("/admin/users/?sort=Email&dir=desc");
  });

  it("goes to the last page when the requested one no longer exists", async () => {
    login("USERS.GETALL");
    resetNavigation("page=5", "/admin/users/");
    vi.mocked(userService.getAll).mockImplementation(async (p) => page((p?.page ?? 1) > 2 ? [] : [user], 2));
    render(<UsersPage />);
    await screen.findByText("an.nguyen");
    expect(userService.getAll).toHaveBeenLastCalledWith({ page: 2, pageSize: 20 });
  });

  it("does not offer to edit or delete the system role, nor to delete one in use", async () => {
    login("ROLES.GETALL", "ROLES.GETBYID", "ROLES.UPDATE", "ROLES.DELETE");
    vi.mocked(roleService.getAll).mockResolvedValue(page([role({ id: "a", name: "ADMIN", isLocked: true }), role({ id: "b" })]));
    render(<RolesPage />);
    const system = within((await screen.findByText("ADMIN")).closest("tr")!);
    expect(system.getByRole("link", { name: "Xem chi tiết" })).toBeInTheDocument();
    expect(system.queryByRole("link", { name: /Sửa/ })).not.toBeInTheDocument();
    expect(system.queryByRole("button")).not.toBeInTheDocument();
    const used = within(screen.getByText("Biên tập").closest("tr")!);
    expect(used.getByRole("button", { name: /Không thể xóa/ })).toBeDisabled();
  });

  it("marks a new contact message as read when it is opened", async () => {
    login("CONTACTMESSAGES.GETALL", "CONTACTMESSAGES.GETBYID", "CONTACTMESSAGES.UPDATESTATUS");
    const message: ContactMessage = {
      id: "m-1", fullName: "Khách A", email: "a@test.local", phone: null, company: null, message: "Xin báo giá", messageStatus: "New", sourcePage: "/lien-he/",
      createdDate: "2026-12-01T00:00:00Z", updatedDate: null,
    };
    vi.mocked(contactAdmin.list).mockResolvedValue(page([message]));
    vi.mocked(contactAdmin.getById).mockResolvedValueOnce(ok(message)).mockResolvedValue(ok({ ...message, messageStatus: "Read" }));
    vi.mocked(contactAdmin.setStatus).mockResolvedValue(ok(null));
    render(<ContactsPage />);
    await userEvent.click(await screen.findByText("Khách A"));
    const drawer = within(screen.getByRole("dialog", { name: "Chi tiết tin nhắn" }));
    expect(await drawer.findByRole("button", { name: "Đánh dấu mới" })).toBeInTheDocument();
    expect(contactAdmin.setStatus).toHaveBeenCalledExactlyOnceWith("m-1", "Read");
    await userEvent.click(drawer.getByRole("button", { name: "Đánh dấu đã xử lý" }));
    expect(contactAdmin.setStatus).toHaveBeenLastCalledWith("m-1", "Handled");
  });

  it("lists categories as a tree and as a flat list once sorted", async () => {
    login("POSTCATEGORIES.GETALL");
    const category = (id: string, name: string, parentId: string | null, sortOrder: number) =>
      ({ id, name, slug: id, description: null, parentId, sortOrder, imageMediaId: null, imageUrl: null, itemCount: 0 }) as AdminCategory;
    vi.mocked(categoryAdmin).mockReturnValue({
      list: async () => ok([category("b", "B cha", null, 1), category("a", "A gốc", null, 2), category("c", "C con", "b", 1)]),
    } as unknown as ReturnType<typeof categoryAdmin>);
    render(<CategoriesPage />);
    await screen.findByText("C con");
    const names = () => screen.getAllByRole("row").slice(1).map((r) => within(r).getAllByRole("cell")[0].textContent);
    expect(names()).toEqual(["B cha", "— C con", "A gốc"]);
    await userEvent.click(screen.getByRole("button", { name: "Tên" }));
    expect(names()).toEqual(["A gốc", "B cha", "C con"]);
  });
});
