namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    /// <summary>Errors shared by every module: input validation, rate limit, server error.</summary>
    [ErrorRange(1000, 1099, "Chung")]
    public static class Common
    {
        public static readonly ErrorDefinition ValidationFailed = E(1001, ErrorKind.Validation, "Dữ liệu không hợp lệ.");
        /// <summary>{0} = field name.</summary>
        public static readonly ErrorDefinition Required = E(1002, ErrorKind.Validation, "{0} là bắt buộc.");
        /// <summary>{0} = field, {1} = max length.</summary>
        public static readonly ErrorDefinition MaxLength = E(1003, ErrorKind.Validation, "{0} tối đa {1} ký tự.");
        /// <summary>{0} = field, {1} = min length.</summary>
        public static readonly ErrorDefinition MinLength = E(1004, ErrorKind.Validation, "{0} tối thiểu {1} ký tự.");
        /// <summary>{0} = field, {1} = min, {2} = max length.</summary>
        public static readonly ErrorDefinition LengthBetween = E(1005, ErrorKind.Validation, "{0} phải từ {1} đến {2} ký tự.");
        /// <summary>{0} = field.</summary>
        public static readonly ErrorDefinition InvalidFormat = E(1006, ErrorKind.Validation, "{0} không đúng định dạng.");
        /// <summary>{0} = field.</summary>
        public static readonly ErrorDefinition InvalidEmail = E(1007, ErrorKind.Validation, "{0} không phải địa chỉ email hợp lệ.");
        /// <summary>{0} = field, {1} = min, {2} = max.</summary>
        public static readonly ErrorDefinition OutOfRange = E(1008, ErrorKind.Validation, "{0} phải nằm trong khoảng {1} đến {2}.");
        /// <summary>{0} = field.</summary>
        public static readonly ErrorDefinition InvalidValue = E(1009, ErrorKind.Validation, "Giá trị của {0} không hợp lệ.");
        /// <summary>{0} = field, {1} = min items.</summary>
        public static readonly ErrorDefinition MinItems = E(1010, ErrorKind.Validation, "{0} phải có ít nhất {1} mục.");
        public static readonly ErrorDefinition MalformedRequest = E(1011, ErrorKind.Validation, "Dữ liệu gửi lên không đúng định dạng.");
        /// <summary>{0} = field.</summary>
        public static readonly ErrorDefinition InvalidUrl = E(1012, ErrorKind.Validation, "{0} phải là đường dẫn đầy đủ (bắt đầu bằng http:// hoặc https://).");
        /// <summary>{0} = field, {1} = min value.</summary>
        public static readonly ErrorDefinition MinValue = E(1013, ErrorKind.Validation, "{0} phải lớn hơn hoặc bằng {1}.");
        /// <summary>{0} = given slug.</summary>
        public static readonly ErrorDefinition InvalidSlug = E(1014, ErrorKind.Validation, "Đường dẫn (slug) '{0}' không hợp lệ: chỉ dùng chữ thường không dấu, chữ số và dấu gạch ngang đơn.");
        /// <summary>{0} = given locale.</summary>
        public static readonly ErrorDefinition InvalidLocale = E(1015, ErrorKind.Validation, "Ngôn ngữ '{0}' không được hỗ trợ. Chỉ chấp nhận 'vi' hoặc 'en'.");
        public static readonly ErrorDefinition TooManyRequests = E(1090, ErrorKind.TooManyRequests, "Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.");
        public static readonly ErrorDefinition Internal = E(1099, ErrorKind.Internal, "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.");
    }
}
