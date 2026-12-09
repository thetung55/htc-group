namespace ProjectCore.Domain.Errors;

/// <summary>
/// Error codes of the API, one nested class per module, one file per module (ErrorCodes.{Module}.cs).
/// Each entry = numeric code + kind (→ HTTP status) + Vietnamese message.
/// Rules: a code is never reused or renumbered; it stays inside its module range ([ErrorRange]).
/// Lookup table for people: docs/error-codes.md (generated from this catalog).
///
/// Ranges: 1000 Chung · 1100 Xác thực · 1200 Người dùng · 1300 Vai trò · 1400 Quyền ·
///         2000 Danh mục · 2100 Sản phẩm · 2200 Bài viết · 2300 Media · 2400 Tài liệu tải về ·
///         2500 Banner · 2600 Video · 2700 Liên hệ · 2800 Nhập dữ liệu · 2900 Dự án · 3000 Trang chủ & Giao diện · 3100 Dịch thuật
/// </summary>
public static partial class ErrorCodes
{
    private static ErrorDefinition E(int code, ErrorKind kind, string message) => new(code, kind, message);
}
