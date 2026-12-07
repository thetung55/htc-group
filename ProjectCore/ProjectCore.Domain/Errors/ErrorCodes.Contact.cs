namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(2700, 2799, "Liên hệ")]
    public static class Contact
    {
        public static readonly ErrorDefinition NotFound = E(2701, ErrorKind.NotFound, "Không tìm thấy tin nhắn liên hệ.");
        public static readonly ErrorDefinition InvalidStatus = E(2702, ErrorKind.Validation, "Trạng thái tin nhắn không hợp lệ.");
    }
}
