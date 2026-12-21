namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(3300, 3399, "Facebook")]
    public static class Facebook
    {
        public static readonly ErrorDefinition NotConfigured = E(3301, ErrorKind.ServiceUnavailable, "Kết nối fanpage Facebook chưa được cấu hình trên máy chủ.");
        public static readonly ErrorDefinition InvalidVerifyToken = E(3302, ErrorKind.Forbidden, "Mã xác minh webhook Facebook không hợp lệ.");
        public static readonly ErrorDefinition InvalidSignature = E(3303, ErrorKind.Forbidden, "Chữ ký webhook Facebook không hợp lệ.");
        public static readonly ErrorDefinition ImportNotFound = E(3304, ErrorKind.NotFound, "Không tìm thấy bài viết Facebook.");
        public static readonly ErrorDefinition AlreadyImported = E(3305, ErrorKind.Conflict, "Bài viết Facebook này đã được tạo thành tin tức.");
    }
}
