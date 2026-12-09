import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";
import { navigationMock, resetNavigation } from "../helpers/next-navigation";
import { toast, toastMock } from "../helpers/toast";

vi.mock("next/navigation", () => navigationMock);
vi.mock("react-hot-toast", () => toastMock);
vi.mock("@/services/auth.service", () => ({
  authService: { getProfile: vi.fn(), updateProfile: vi.fn(), changePassword: vi.fn(), logout: vi.fn() },
}));

import ProfilePage from "@/app/(backoffice)/admin/profile/page";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth-store";
import type { User } from "@/types/user";

const svc = vi.mocked(authService);

const profile = {
  id: "u1", userName: "alice", email: "alice@example.com", fullName: "Alice Nguyen", phoneNumber: "0912345678",
  gender: "Female", dateOfBirth: "1990-05-01T00:00:00", address: "Hà Nội", avatarUrl: "https://cdn/x.png",
} as unknown as User;

const okRes = <T,>(data: T, message = "OK") => ({ success: true, data, message, errorCode: null, errors: [] }) as never;

function apiError(status: number, errorCode: number, message: string) {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError("fail", "ERR", config, null, {
    status, statusText: "", headers: {}, config, data: { success: false, data: null, message, errorCode, errors: [] },
  });
}

async function changePassword(current: string, next: string, confirm = next) {
  await userEvent.type(screen.getByLabelText("Mật khẩu hiện tại"), current);
  await userEvent.type(screen.getByLabelText("Mật khẩu mới"), next);
  await userEvent.type(screen.getByLabelText("Nhập lại mật khẩu mới"), confirm);
  await userEvent.click(screen.getByRole("button", { name: "Đổi mật khẩu" }));
}

beforeEach(() => {
  resetNavigation("", "/admin/profile/");
  Object.values(svc).forEach((f) => f.mockReset());
  toast.success.mockReset();
  toast.error.mockReset();
  svc.getProfile.mockResolvedValue(okRes(profile));
  useAuthStore.getState().setAuth({ id: "u1", userName: "alice", email: "alice@example.com", permissions: [] }, "old-acc", "old-ref");
});

describe("Profile page", () => {
  it("loads the profile into the form; save stays disabled until something changes", async () => {
    render(<ProfilePage />);
    expect(await screen.findByLabelText("Họ tên")).toHaveValue("Alice Nguyen");
    expect(screen.getByLabelText("Số điện thoại")).toHaveValue("0912345678");
    expect(screen.getByLabelText("Ngày sinh")).toHaveValue("1990-05-01");
    expect(screen.getByRole("button", { name: "Lưu thay đổi" })).toBeDisabled();
  });

  it("shows the load error", async () => {
    svc.getProfile.mockResolvedValue({ success: false, data: null, message: "Không tải được", errorCode: 1, errors: [] } as never);
    render(<ProfilePage />);
    expect(await screen.findByText("Không tải được")).toBeInTheDocument();
  });

  it("saves trimmed fields, keeps the avatar and reloads", async () => {
    svc.updateProfile.mockResolvedValue(okRes(profile, "Đã lưu"));
    render(<ProfilePage />);
    const name = await screen.findByLabelText("Họ tên");
    await userEvent.clear(name);
    await userEvent.type(name, "  Alice N  ");
    await userEvent.clear(screen.getByLabelText("Địa chỉ"));
    await userEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    await waitFor(() => expect(svc.updateProfile).toHaveBeenCalledTimes(1));
    expect(svc.updateProfile).toHaveBeenCalledWith({
      fullName: "Alice N", phoneNumber: "0912345678", gender: "Female", dateOfBirth: "1990-05-01",
      address: undefined, avatarUrl: "https://cdn/x.png",
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Đã lưu"));
    await waitFor(() => expect(svc.getProfile).toHaveBeenCalledTimes(2));
  });

  it("rejects a malformed phone number without calling the API", async () => {
    render(<ProfilePage />);
    const phone = await screen.findByLabelText("Số điện thoại");
    await userEvent.clear(phone);
    await userEvent.type(phone, "12345");
    await userEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    expect(await screen.findByText(/Số điện thoại không đúng định dạng/)).toBeInTheDocument();
    expect(svc.updateProfile).not.toHaveBeenCalled();
  });

  it("change password: client rules run before the API", async () => {
    render(<ProfilePage />);
    await screen.findByLabelText("Họ tên");
    await changePassword("OldPass123", "NewPass123", "Other12345");
    expect(await screen.findByText("Mật khẩu nhập lại không khớp")).toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText("Mật khẩu mới"));
    await userEvent.clear(screen.getByLabelText("Nhập lại mật khẩu mới"));
    await userEvent.type(screen.getByLabelText("Mật khẩu mới"), "OldPass123");
    await userEvent.type(screen.getByLabelText("Nhập lại mật khẩu mới"), "OldPass123");
    await userEvent.click(screen.getByRole("button", { name: "Đổi mật khẩu" }));
    expect(await screen.findByText("Mật khẩu mới phải khác mật khẩu hiện tại")).toBeInTheDocument();
    expect(svc.changePassword).not.toHaveBeenCalled();
  });

  it("change password success: stores the new session, sets the cookie and clears the form", async () => {
    const user = { id: "u1", userName: "alice", email: "alice@example.com", permissions: ["x"] };
    svc.changePassword.mockResolvedValue(okRes({ accessToken: "new-acc", refreshToken: "new-ref", user }, "Đã đổi"));
    render(<ProfilePage />);
    await screen.findByLabelText("Họ tên");
    await changePassword("OldPass123", "NewPass123");

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Đã đổi"));
    expect(svc.changePassword).toHaveBeenCalledWith({ currentPassword: "OldPass123", newPassword: "NewPass123" });
    const s = useAuthStore.getState();
    expect(s.accessToken).toBe("new-acc");
    expect(s.refreshToken).toBe("new-ref");
    expect(document.cookie).toContain("auth-token=new-acc");
    expect(screen.getByLabelText("Mật khẩu hiện tại")).toHaveValue("");
  });

  it("wrong current password (1107) is shown on that field, not as a toast", async () => {
    svc.changePassword.mockRejectedValue(apiError(400, 1107, "Mật khẩu hiện tại không đúng."));
    render(<ProfilePage />);
    await screen.findByLabelText("Họ tên");
    await changePassword("Wrong1234", "NewPass123");

    expect(await screen.findByText("Mật khẩu hiện tại không đúng.")).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    expect(useAuthStore.getState().accessToken).toBe("old-acc");
  });

  it("other errors become a toast", async () => {
    svc.changePassword.mockRejectedValue(apiError(500, 9999, "Lỗi máy chủ"));
    render(<ProfilePage />);
    await screen.findByLabelText("Họ tên");
    await changePassword("OldPass123", "NewPass123");
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
  });
});
