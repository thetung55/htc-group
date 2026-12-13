namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(3200, 3299, "Nhật ký hoạt động")]
    public static class Audit
    {
        public static readonly ErrorDefinition NotFound = E(3201, ErrorKind.NotFound, "Không tìm thấy bản ghi nhật ký hoạt động.");
    }
}
