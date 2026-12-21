import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { navigationMock, resetNavigation, router } from "../helpers/next-navigation";
import { toast, toastMock } from "../helpers/toast";

vi.mock("next/navigation", () => navigationMock);
vi.mock("react-hot-toast", () => toastMock);
vi.mock("@/services/auth.service", () => ({ authService: { login: vi.fn() } }));

import LoginPage from "@/app/(backoffice)/(auth)/login/page";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth-store";

const login = vi.mocked(authService.login);
const user = { id: "u1", userName: "alice", email: "alice@example.com", permissions: [] };

async function submit(name: string, password: string) {
  await userEvent.type(await screen.findByLabelText("Tên đăng nhập hoặc email"), name);
  await userEvent.type(screen.getByLabelText("Mật khẩu"), password);
  await userEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));
}

beforeEach(() => {
  resetNavigation("", "/login/");
  login.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
  useAuthStore.getState().logout();
});

describe("Login page", () => {
  it("links to forgot password", async () => {
    const { container } = render(<LoginPage />);
    expect(container.querySelector("form")).toHaveAttribute("method", "post");
    expect(await screen.findByRole("link", { name: "Quên mật khẩu?" }))
      .toHaveAttribute("href", expect.stringMatching(/^\/forgot-password\/?$/));
  });

  it("requires both fields", async () => {
    render(<LoginPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Đăng nhập" }));
    expect(await screen.findByText("Vui lòng nhập tên đăng nhập hoặc email")).toBeInTheDocument();
    expect(screen.getByText("Vui lòng nhập mật khẩu")).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it("success stores the session, sets the cookie and goes to a safe returnUrl", async () => {
    resetNavigation("returnUrl=/admin/posts/", "/login/");
    login.mockResolvedValue({ success: true, data: { accessToken: "acc", refreshToken: "ref", user }, message: "", errorCode: null, errors: [] } as never);
    render(<LoginPage />);
    await submit("alice", "Secret123");

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/admin/posts/"));
    expect(login).toHaveBeenCalledWith({ userNameOrEmail: "alice", password: "Secret123" });
    expect(useAuthStore.getState().accessToken).toBe("acc");
    expect(document.cookie).toContain("auth-token=acc");
  });

  it("ignores a returnUrl outside /admin (no open redirect)", async () => {
    resetNavigation("returnUrl=https://evil.example/admin", "/login/");
    login.mockResolvedValue({ success: true, data: { accessToken: "acc", refreshToken: "ref", user }, message: "", errorCode: null, errors: [] } as never);
    render(<LoginPage />);
    await submit("alice", "Secret123");
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/admin/"));
  });

  it("failure shows a toast and stores nothing", async () => {
    login.mockResolvedValue({ success: false, data: null, message: "Sai thông tin đăng nhập", errorCode: 1101, errors: [] } as never);
    render(<LoginPage />);
    await submit("alice", "bad");
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Sai thông tin đăng nhập"));
    expect(useAuthStore.getState().accessToken).toBeFalsy();
    expect(router.replace).not.toHaveBeenCalled();
  });
});
