namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(2900, 2999, "Dự án")]
    public static class Project
    {
        public static readonly ErrorDefinition NotFound = E(2901, ErrorKind.NotFound, "Không tìm thấy dự án.");
        /// <summary>{0} = slug.</summary>
        public static readonly ErrorDefinition SlugExists = E(2902, ErrorKind.Conflict, "Đường dẫn '{0}' đã được dùng cho một dự án khác.");
        public static readonly ErrorDefinition InvalidKind = E(2903, ErrorKind.Validation, "Phân loại dự án không hợp lệ.");
        public static readonly ErrorDefinition InvalidArea = E(2904, ErrorKind.Validation, "Diện tích dự án phải là số dương.");
        public static readonly ErrorDefinition TypeNotFound = E(2905, ErrorKind.NotFound, "Không tìm thấy loại dự án.");
        /// <summary>{0} = slug.</summary>
        public static readonly ErrorDefinition TypeSlugExists = E(2906, ErrorKind.Conflict, "Đường dẫn loại dự án '{0}' đã tồn tại.");
        public static readonly ErrorDefinition TypeInUse = E(2907, ErrorKind.BusinessRule, "Không thể xóa loại dự án vì vẫn còn dự án hoặc khoảng diện tích đang liên kết.");
        public static readonly ErrorDefinition AreaRangeNotFound = E(2908, ErrorKind.NotFound, "Không tìm thấy khoảng diện tích.");
        public static readonly ErrorDefinition InvalidAreaRangeBounds = E(2909, ErrorKind.Validation, "Giới hạn diện tích phải là số dương.");
        public static readonly ErrorDefinition InvalidAreaRangeOrder = E(2910, ErrorKind.Validation, "Diện tích tối thiểu phải nhỏ hơn diện tích tối đa.");
        public static readonly ErrorDefinition InvalidFilter = E(2911, ErrorKind.Validation, "Tổ hợp bộ lọc dự án không hợp lệ.");
        public static readonly ErrorDefinition MigrationConflict = E(2912, ErrorKind.Conflict, "Phát hiện xung đột dữ liệu khi chuyển đổi dự án.");
        public static readonly ErrorDefinition AreaRangeTypeMismatch = E(2913, ErrorKind.Validation, "Khoảng diện tích không thuộc loại dự án đã chọn.");
    }
}
