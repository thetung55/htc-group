import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";
import { navigationMock, resetNavigation, router } from "../helpers/next-navigation";
import { toast, toastMock } from "../helpers/toast";

vi.mock("next/navigation", () => navigationMock);
vi.mock("react-hot-toast", () => toastMock);
vi.mock("@/services/auth.service", () => ({ authService: { resetPassword: vi.fn() } }));

import ResetPasswordPage from "@/app/(backoffice)/(auth)/reset-password/page";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth-store";

const reset = vi.mocked(authService.resetPassword);

function apiError(status: number, errorCode: number, message: string, errors: unknown[] = []) {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError("fail", "ERR", config, null, {
    status, statusText: "", headers: {}, config, data: { success: false, data: null, message, errorCode, errors },
  });
}

async function fill(newPassword: string, confirm = newPassword) {
  await userEvent.type(await screen.findByLabelText("Mật khẩu mới"), newPassword);
  await userEvent.type(screen.getByLabelText("Nhập lại mật khẩu mới"), confirm);
  await userEvent.click(screen.getByRole("button", { name: "Đặt lại mật khẩu" }));
}

beforeEach(() => {
  resetNavigation("token=abc_123-XYZ");
  reset.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
});

describe("Reset password page", () => {
  it("without a token shows the invalid-link screen", async () => {
    resetNavigation("");
    render(<ResetPasswordPage />);
    expect(await screen.findByRole("heading", { name: "Liên kết không hợp lệ" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Yêu cầu liên kết mới" }));
    expect(router.push).toHaveBeenCalledWith("/forgot-password/");
  });

  it("checks length and confirmation before calling the API", async () => {
    render(<ResetPasswordPage />);
    await fill("short");
    expect(await screen.findByText("Mật khẩu tối thiểu 8 ký tự")).toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText("Mật khẩu mới"));
    await userEvent.clear(screen.getByLabelText("Nhập lại mật khẩu mới"));
    await fill("LongEnough1", "Different1");
    expect(await screen.findByText("Mật khẩu nhập lại không khớp")).toBeInTheDocument();
    expect(reset).not.toHaveBeenCalled();
  });

  it("sends the token from the URL, signs out locally and goes to login", async () => {
    useAuthStore.getState().setAuth({ id: "u", userName: "a", email: "a@x.com", permissions: [] }, "acc", "ref");
    document.cookie = "auth-token=acc; path=/";
    reset.mockResolvedValue({ success: true, data: null, message: "Đặt lại mật khẩu thành công.", errorCode: null, errors: [] });

    render(<ResetPasswordPage />);
    await fill("NewPassw0rd!");

    await waitFor(() => expect(reset).toHaveBeenCalledWith({ token: "abc_123-XYZ", newPassword: "NewPassw0rd!" }));
    expect(router.replace).toHaveBeenCalledWith("/login/");
    expect(toast.success).toHaveBeenCalledWith("Đặt lại mật khẩu thành công.");
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(document.cookie).not.toContain("auth-token=acc");
  });

  it("an expired or used link (1106) switches to the invalid-link screen", async () => {
    reset.mockRejectedValue(apiError(400, 1106, "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn."));
    render(<ResetPasswordPage />);
    await fill("NewPassw0rd!");
    expect(await screen.findByRole("heading", { name: "Liên kết không hợp lệ" })).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("shows a server validation error on the password field", async () => {
    reset.mockRejectedValue(apiError(400, 1001, "Dữ liệu không hợp lệ.", [
      { field: "newPassword", code: 1005, message: "Mật khẩu mới phải từ 8 đến 72 ký tự." },
    ]));
    render(<ResetPasswordPage />);
    await fill("NewPassw0rd!");
    expect(await screen.findByText("Mật khẩu mới phải từ 8 đến 72 ký tự.")).toBeInTheDocument();
  });
});
