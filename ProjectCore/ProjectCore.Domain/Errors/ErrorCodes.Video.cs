namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(2600, 2699, "Video")]
    public static class Video
    {
        public static readonly ErrorDefinition NotFound = E(2601, ErrorKind.NotFound, "Không tìm thấy video.");
        public static readonly ErrorDefinition InvalidSource = E(2602, ErrorKind.Validation, "Vui lòng chọn một tệp video hoặc nhập một liên kết video.");
        public static readonly ErrorDefinition InvalidExternalUrl = E(2603, ErrorKind.Validation, "Liên kết video YouTube hoặc Facebook không hợp lệ.");
    }
}
