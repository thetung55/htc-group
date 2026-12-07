namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(2200, 2299, "Bài viết")]
    public static class Post
    {
        public static readonly ErrorDefinition NotFound = E(2201, ErrorKind.NotFound, "Không tìm thấy bài viết.");
        /// <summary>{0} = slug.</summary>
        public static readonly ErrorDefinition SlugExists = E(2202, ErrorKind.Conflict, "Đường dẫn '{0}' đã được dùng cho một bài viết khác.");
        /// <summary>{0} = slug.</summary>
        public static readonly ErrorDefinition SlugReserved = E(2203, ErrorKind.Conflict, "Đường dẫn '{0}' trùng với một trang có sẵn của website.");
        public static readonly ErrorDefinition InvalidType = E(2204, ErrorKind.Validation, "Loại bài viết không hợp lệ.");
    }
}
