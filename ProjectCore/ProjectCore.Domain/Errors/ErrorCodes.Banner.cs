namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(2500, 2599, "Banner")]
    public static class Banner
    {
        public static readonly ErrorDefinition NotFound = E(2501, ErrorKind.NotFound, "Không tìm thấy banner.");
        public static readonly ErrorDefinition InvalidLink = E(2502, ErrorKind.Validation, "Liên kết của banner không hợp lệ (dùng đường dẫn bắt đầu bằng / hoặc http(s)://).");
    }
}
