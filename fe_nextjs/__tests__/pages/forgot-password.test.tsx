import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { navigationMock, resetNavigation } from "../helpers/next-navigation";
import { toast, toastMock } from "../helpers/toast";

vi.mock("next/navigation", () => navigationMock);
vi.mock("react-hot-toast", () => toastMock);
vi.mock("@/services/auth.service", () => ({ authService: { forgotPassword: vi.fn() } }));

import ForgotPasswordPage from "@/app/(backoffice)/(auth)/forgot-password/page";
import { authService } from "@/services/auth.service";
import { AxiosError, AxiosHeaders } from "axios";

const SENT = "Nếu email đã được đăng ký, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.";
const forgot = vi.mocked(authService.forgotPassword);

beforeEach(() => {
  resetNavigation();
  forgot.mockReset();
  toast.error.mockReset();
});

describe("Forgot password page", () => {
  it("validates the email before calling the API", async () => {
    render(<ForgotPasswordPage />);
    await userEvent.click(screen.getByRole("button", { name: "Gửi liên kết đặt lại" }));
    expect(await screen.findByText("Vui lòng nhập email")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Email"), "not-an-email");
    await userEvent.click(screen.getByRole("button", { name: "Gửi liên kết đặt lại" }));
    expect(await screen.findByText("Email không hợp lệ")).toBeInTheDocument();
    expect(forgot).not.toHaveBeenCalled();
  });

  it("sends the email and shows the API's neutral message", async () => {
    forgot.mockResolvedValue({ success: true, data: null, message: SENT, errorCode: null, errors: [] });
    render(<ForgotPasswordPage />);

    await userEvent.type(screen.getByLabelText("Email"), "  alice@example.com ");
    await userEvent.click(screen.getByRole("button", { name: "Gửi liên kết đặt lại" }));

    expect(await screen.findByRole("status")).toHaveTextContent(SENT);
    expect(forgot).toHaveBeenCalledWith({ email: "alice@example.com" });
    expect(screen.getByRole("link", { name: "Quay lại đăng nhập" })).toHaveAttribute("href", expect.stringMatching(/^\/login\/?$/));
  });

  it("can send the link again", async () => {
    forgot.mockResolvedValue({ success: true, data: null, message: SENT, errorCode: null, errors: [] });
    render(<ForgotPasswordPage />);
    await userEvent.type(screen.getByLabelText("Email"), "alice@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Gửi liên kết đặt lại" }));
    await userEvent.click(await screen.findByRole("button", { name: "Gửi lại" }));
    await waitFor(() => expect(forgot).toHaveBeenCalledTimes(2));
    expect(forgot).toHaveBeenLastCalledWith({ email: "alice@example.com" });
  });

  it("shows the rate-limit message from the API", async () => {
    const config = { headers: new AxiosHeaders() };
    forgot.mockRejectedValue(new AxiosError("429", "ERR", config, null, {
      status: 429, statusText: "", headers: {}, config,
      data: { success: false, data: null, message: "Bạn thao tác quá nhiều lần.", errorCode: 1090, errors: [] },
    }));
    render(<ForgotPasswordPage />);
    await userEvent.type(screen.getByLabelText("Email"), "alice@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Gửi liên kết đặt lại" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Bạn thao tác quá nhiều lần. (mã 1090)"));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
