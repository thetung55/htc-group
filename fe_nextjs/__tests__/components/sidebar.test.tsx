import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { navigationMock, resetNavigation, router } from "../helpers/next-navigation";

vi.mock("next/navigation", () => navigationMock);
vi.mock("@/services/auth.service", () => ({ authService: { logout: vi.fn() } }));

import { Sidebar } from "@/components/layout/sidebar";
import RemovedAdminProductsPage from "@/app/(backoffice)/admin/products/page";
import RemovedAdminNewProductPage from "@/app/(backoffice)/admin/products/new/page";
import RemovedAdminEditProductPage from "@/app/(backoffice)/admin/products/[id]/page";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth-store";

const logout = vi.mocked(authService.logout);

beforeEach(() => {
  resetNavigation("", "/admin/");
  logout.mockReset();
  useAuthStore.getState().setAuth({ id: "u1", userName: "alice", email: "alice@example.com", permissions: [] }, "acc", "ref");
  document.cookie = "auth-token=acc; path=/";
});

describe("Sidebar", () => {
  it("the user block links to the profile page", () => {
    render(<Sidebar />);
    const link = screen.getByRole("link", { name: /alice/ });
    expect(link).toHaveAttribute("href", expect.stringMatching(/^\/admin\/profile\/?$/));
    expect(link).not.toHaveAttribute("aria-current");
  });

  it("marks the profile link current on the profile page", () => {
    resetNavigation("", "/admin/profile/");
    render(<Sidebar />);
    expect(screen.getByRole("link", { name: /alice/ })).toHaveAttribute("aria-current", "page");
  });

  it("hides menu items the user has no permission for", () => {
    render(<Sidebar />);
    expect(screen.getByRole("link", { name: "Bảng điều khiển" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Người dùng" })).not.toBeInTheDocument();
  });

  it.each([
    { permissions: ["POSTS.GETALL", "FACEBOOKPOSTIMPORTS.GETALL"], href: "/admin/posts/" },
    { permissions: ["FACEBOOKPOSTIMPORTS.GETALL"], href: "/admin/facebook-posts/" },
  ])("groups Facebook imports under Bài viết for permitted users", ({ permissions, href }) => {
    resetNavigation("", "/admin/facebook-posts/");
    useAuthStore.getState().setAuth({ id: "u1", userName: "alice", email: "alice@example.com", permissions }, "acc", "ref");
    render(<Sidebar />);
    expect(screen.getByRole("link", { name: "Bài viết" }).getAttribute("href")?.replace(/\/$/, "")).toBe(href.replace(/\/$/, ""));
    expect(screen.getByRole("link", { name: "Bài viết" })).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("link", { name: "Bài từ Facebook" })).not.toBeInTheDocument();
  });

  it("logout signs out locally even when the API call fails", async () => {
    logout.mockRejectedValue(new Error("network"));
    render(<Sidebar />);
    await userEvent.click(screen.getByRole("button", { name: "Đăng xuất" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/login/"));
    expect(logout).toHaveBeenCalledOnce();
    expect(useAuthStore.getState().accessToken).toBeFalsy();
    expect(document.cookie).not.toContain("auth-token=acc");
  });

  it("preserves the new account when another tab signs in during logout", async () => {
    logout.mockImplementation(async () => {
      useAuthStore.getState().setAuth({ id: "u2", userName: "bob", email: "bob@example.com", permissions: [] }, "new-acc", "new-ref");
      throw new Error("session changed");
    });

    render(<Sidebar />);
    await userEvent.click(screen.getByRole("button", { name: "Đăng xuất" }));

    expect(useAuthStore.getState().accessToken).toBe("new-acc");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("omits Products from admin Sidebar even with legacy product permissions and returns 404 on /admin/products routes", () => {
    useAuthStore.getState().setAuth(
      { id: "u3", userName: "admin", email: "admin@ravenblack.vn", permissions: ["PRODUCTS.GETALL", "PRODUCTCATEGORIES.GETALL"] },
      "acc",
      "ref",
    );
    render(<Sidebar />);
    expect(screen.queryByRole("link", { name: "Sản phẩm" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Danh mục" })).not.toBeInTheDocument();

    expect(() => RemovedAdminProductsPage()).toThrow();
    expect(() => RemovedAdminNewProductPage()).toThrow();
    expect(() => RemovedAdminEditProductPage()).toThrow();
  });
});
