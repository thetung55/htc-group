namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(2100, 2199, "Sản phẩm")]
    public static class Product
    {
        public static readonly ErrorDefinition NotFound = E(2101, ErrorKind.NotFound, "Không tìm thấy sản phẩm.");
        /// <summary>{0} = slug.</summary>
        public static readonly ErrorDefinition SlugExists = E(2102, ErrorKind.Conflict, "Đường dẫn '{0}' đã được dùng cho một sản phẩm khác.");
    }
}
