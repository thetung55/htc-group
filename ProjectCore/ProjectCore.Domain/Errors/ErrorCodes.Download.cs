namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(2400, 2499, "Tài liệu tải về")]
    public static class Download
    {
        public static readonly ErrorDefinition NotFound = E(2401, ErrorKind.NotFound, "Không tìm thấy tài liệu.");
        /// <summary>{0} = slug.</summary>
        public static readonly ErrorDefinition SlugExists = E(2402, ErrorKind.Conflict, "Đường dẫn '{0}' đã được dùng cho một tài liệu khác.");
        public static readonly ErrorDefinition FileAndUrl = E(2403, ErrorKind.Validation, "Chỉ chọn một trong hai: tệp trong thư viện hoặc đường dẫn ngoài.");
        public static readonly ErrorDefinition InvalidFileType = E(2404, ErrorKind.Validation, "Loại tệp của tài liệu không hợp lệ.");
        public static readonly ErrorDefinition FileMissing = E(2405, ErrorKind.NotFound, "Tài liệu chưa có tệp để tải về.");
    }
}
