import type { ApiError, ApiResponse } from "@/types/api";
import axios from "axios";

/** Error codes (ProjectCore/docs/error-codes.md) whose message belongs to a form field although the API sends no `field`. */
const CODE_FIELDS: Record<number, string> = {
  1014: "slug", // slug không hợp lệ
  2002: "slug", // danh mục: slug trùng
  2102: "slug", // sản phẩm: slug trùng
  2202: "slug", // bài viết: slug trùng
  2203: "slug", // bài viết: slug trùng trang có sẵn
  2402: "slug", // tài liệu: slug trùng
  1202: "email", // email đã dùng
  1203: "userName", // tên đăng nhập đã dùng
  1107: "currentPassword", // mật khẩu hiện tại không đúng
  1108: "newPassword", // mật khẩu mới trùng mật khẩu cũ
};

const NETWORK_ERROR = "Không kết nối được máy chủ. Vui lòng thử lại sau.";
const UNKNOWN_ERROR = "Đã xảy ra lỗi không xác định. Vui lòng thử lại.";

/** The ApiResponse body of a failed axios call, when the API sent one. */
function apiBody(error: unknown): ApiResponse | null {
  if (!axios.isAxiosError(error) || !error.response?.data) return null;
  const data = error.response.data as Partial<ApiResponse>;
  return typeof data === "object" && typeof data.message === "string" ? (data as ApiResponse) : null;
}

/** "Thông báo (mã 1202)" — the code helps support look the error up. */
function withCode(message: string, code?: number | null): string {
  return code ? `${message} (mã ${code})` : message;
}

/** Message of a response with `success: false` (HTTP 2xx), with its error code. */
export function apiErrorText(r: Pick<ApiResponse, "message" | "errorCode" | "errors">): string {
  return withCode(r.message || r.errors?.[0]?.message || UNKNOWN_ERROR, r.errorCode);
}

/**
 * User-facing message of any error, with the API error code when there is one:
 * ApiResponse body → its Vietnamese message (plus the trace id on HTTP 5xx); no response → network message; anything else → generic message.
 */
export function extractErrorMessage(error: unknown): string {
  const body = apiBody(error);
  if (body) {
    const text = apiErrorText(body);
    // Server faults only: the user can report this id; other errors are theirs to fix.
    const isServerError = axios.isAxiosError(error) && (error.response?.status ?? 0) >= 500;
    return isServerError && body.traceId ? `${text} Mã tra cứu: ${body.traceId}` : text;
  }
  if (axios.isAxiosError(error)) return error.response ? UNKNOWN_ERROR : NETWORK_ERROR;
  return UNKNOWN_ERROR;
}

/** The API error code of a failed call, or null. */
export function extractErrorCode(error: unknown): number | null {
  return apiBody(error)?.errorCode ?? null;
}

/** Field → message map from an ApiResponse error list (first message per field). */
export function fieldErrorsOf(errors: ApiError[] | undefined, errorCode?: number | null, message?: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const e of errors ?? []) {
    const field = e.field ?? CODE_FIELDS[e.code];
    if (field && !(field in result)) result[field] = e.message;
  }
  if (errorCode && CODE_FIELDS[errorCode] && message && !(CODE_FIELDS[errorCode] in result)) {
    result[CODE_FIELDS[errorCode]] = message;
  }
  return result;
}

/**
 * Field errors of a failed call, keyed by the request field name (camelCase, e.g. "name", "specs[0].value")
 * or by its alias.
 * Empty when the error is not about specific fields.
 */
export function extractFieldErrors(error: unknown, aliases: Record<string, string> = {}): Record<string, string> {
  const body = apiBody(error);
  if (!body) return {};
  // aliases: API field → form key when they differ (e.g. { fileMediaId: "file" })
  return Object.fromEntries(
    Object.entries(fieldErrorsOf(body.errors, body.errorCode, body.message)).map(([k, v]) => [aliases[k] ?? k, v]),
  );
}

/**
 * Shows field errors on a react-hook-form form; returns true when at least one field of the form got an error.
 * Pass the form's field names so errors for other fields are not set.
 */
export function applyFieldErrors<TField extends string>(
  error: unknown,
  fields: readonly TField[],
  setError: (name: TField, error: { type: string; message: string }) => void,
): boolean {
  let applied = false;
  for (const [field, message] of Object.entries(extractFieldErrors(error))) {
    if ((fields as readonly string[]).includes(field)) {
      setError(field as TField, { type: "server", message });
      applied = true;
    }
  }
  return applied;
}

/**
 * Check if an ApiResponse indicates success.
 * Use this instead of manually checking response.success everywhere.
 */
export function isSuccess<T>(response: ApiResponse<T>): response is ApiResponse<T> & { data: T } {
  return response.success === true;
}
