import { describe, expect, it } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";
import { extractErrorCode, extractErrorMessage, extractFieldErrors, fieldErrorsOf } from "@/lib/error";

function apiError(status: number, body: object) {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError("fail", "ERR", config, null, { status, statusText: "", headers: {}, config, data: body });
}

describe("account error codes", () => {
  it("maps 1107 (wrong current password) to the currentPassword field", () => {
    expect(fieldErrorsOf([], 1107, "Mật khẩu hiện tại không đúng.")).toEqual({ currentPassword: "Mật khẩu hiện tại không đúng." });
  });

  it("maps 1108 (same password) to the newPassword field", () => {
    expect(fieldErrorsOf([], 1108, "Mật khẩu mới phải khác mật khẩu hiện tại.")).toEqual({
      newPassword: "Mật khẩu mới phải khác mật khẩu hiện tại.",
    });
  });

  it("reads the code and message of an API error", () => {
    const err = apiError(400, { success: false, message: "Liên kết không hợp lệ.", errorCode: 1106, errors: [] });
    expect(extractErrorCode(err)).toBe(1106);
    expect(extractErrorMessage(err)).toBe("Liên kết không hợp lệ. (mã 1106)");
  });

  it("shows the trace id of a server error only", () => {
    const body = { success: false, message: "Lỗi hệ thống.", errorCode: 1099, errors: [], traceId: "abc123" };
    expect(extractErrorMessage(apiError(500, body))).toBe("Lỗi hệ thống. (mã 1099) Mã tra cứu: abc123");
    expect(extractErrorMessage(apiError(400, body))).toBe("Lỗi hệ thống. (mã 1099)");
  });

  it("returns validation errors keyed by field", () => {
    const err = apiError(400, {
      success: false, message: "Dữ liệu không hợp lệ.", errorCode: 1001,
      errors: [{ field: "newPassword", code: 1005, message: "Mật khẩu mới phải từ 8 đến 72 ký tự." }],
    });
    expect(extractFieldErrors(err)).toEqual({ newPassword: "Mật khẩu mới phải từ 8 đến 72 ký tự." });
  });

  it("explains a network failure", () => {
    const config = { headers: new AxiosHeaders() };
    expect(extractErrorMessage(new AxiosError("Network Error", "ERR_NETWORK", config))).toBe(
      "Không kết nối được máy chủ. Vui lòng thử lại sau.",
    );
  });
});
