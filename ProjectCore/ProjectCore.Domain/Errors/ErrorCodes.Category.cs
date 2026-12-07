namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    /// <summary>Product, post and download categories. {0} is the category kind, e.g. "danh mục sản phẩm".</summary>
    [ErrorRange(2000, 2099, "Danh mục")]
    public static class Category
    {
        /// <summary>{0} = kind.</summary>
        public static readonly ErrorDefinition NotFound = E(2001, ErrorKind.NotFound, "Không tìm thấy {0}.");
        /// <summary>{0} = kind, {1} = slug.</summary>
        public static readonly ErrorDefinition SlugExists = E(2002, ErrorKind.Conflict, "Đường dẫn '{1}' đã được dùng cho một {0} khác.");
        /// <summary>{0} = kind, {1} = name, {2} = item count.</summary>
        public static readonly ErrorDefinition HasItems = E(2003, ErrorKind.BusinessRule, "Không thể xóa {0} '{1}' vì còn {2} mục thuộc danh mục này.");
        /// <summary>{0} = kind, {1} = name.</summary>
        public static readonly ErrorDefinition HasChildren = E(2004, ErrorKind.BusinessRule, "Không thể xóa {0} '{1}' vì còn danh mục con.");
        public static readonly ErrorDefinition CircularParent = E(2005, ErrorKind.BusinessRule, "Không thể đặt danh mục vào chính nó hoặc vào danh mục con của nó.");
        /// <summary>{0} = kind.</summary>
        public static readonly ErrorDefinition ParentNotFound = E(2006, ErrorKind.Validation, "Không tìm thấy {0} cha đã chọn.");
        /// <summary>{0} = kind.</summary>
        public static readonly ErrorDefinition SelectedNotFound = E(2007, ErrorKind.Validation, "Một số {0} đã chọn không tồn tại.");
    }
}
