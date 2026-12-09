namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(3000, 3099, "Trang chủ & Giao diện")]
    public static class HomeContent
    {
        public static readonly ErrorDefinition PartnerNotFound = E(3001, ErrorKind.NotFound, "Không tìm thấy đối tác.");
        public static readonly ErrorDefinition InvalidPartnerWebsite = E(3002, ErrorKind.Validation, "Liên kết website đối tác không hợp lệ (chỉ chấp nhận http:// hoặc https://).");
        public static readonly ErrorDefinition TestimonialNotFound = E(3003, ErrorKind.NotFound, "Không tìm thấy nhận xét khách hàng.");
        /// <summary>{0} = color field or value.</summary>
        public static readonly ErrorDefinition InvalidColorHex = E(3004, ErrorKind.Validation, "Mã màu '{0}' không hợp lệ (cần định dạng #RRGGBB).");
        /// <summary>{0} = font name.</summary>
        public static readonly ErrorDefinition UnsupportedFont = E(3005, ErrorKind.Validation, "Phông chữ '{0}' không nằm trong danh sách được hỗ trợ.");
    }
}
