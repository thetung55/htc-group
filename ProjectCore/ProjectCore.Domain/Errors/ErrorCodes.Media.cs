namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(2300, 2399, "Media")]
    public static class Media
    {
        public static readonly ErrorDefinition NotFound = E(2301, ErrorKind.NotFound, "Không tìm thấy tệp trong thư viện media.");
        public static readonly ErrorDefinition SelectedNotFound = E(2302, ErrorKind.Validation, "Một số tệp đã chọn không còn trong thư viện media.");
        /// <summary>{0} = file name.</summary>
        public static readonly ErrorDefinition InUse = E(2303, ErrorKind.BusinessRule, "Không thể xóa tệp '{0}' vì đang được dùng ở nội dung khác.");
        /// <summary>{0} = allowed extensions.</summary>
        public static readonly ErrorDefinition TypeNotAllowed = E(2304, ErrorKind.Validation, "Loại tệp không được phép. Chỉ chấp nhận: {0}.");
        public static readonly ErrorDefinition Empty = E(2305, ErrorKind.Validation, "Tệp rỗng.");
        /// <summary>{0} = max size in MB.</summary>
        public static readonly ErrorDefinition TooLarge = E(2306, ErrorKind.Validation, "Tệp vượt quá dung lượng cho phép ({0} MB).");
        public static readonly ErrorDefinition ContentMismatch = E(2307, ErrorKind.Validation, "Nội dung tệp không khớp với phần mở rộng.");
        /// <summary>{0} = file name.</summary>
        public static readonly ErrorDefinition NotImage = E(2308, ErrorKind.Validation, "Tệp '{0}' không phải là ảnh.");
        /// <summary>{0} = file name.</summary>
        public static readonly ErrorDefinition NotVideo = E(2309, ErrorKind.Validation, "Tệp '{0}' không phải là video.");
    }
}
