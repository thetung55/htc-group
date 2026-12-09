namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(3100, 3199, "Dịch thuật")]
    public static class Translation
    {
        /// <summary>{0} = resource name.</summary>
        public static readonly ErrorDefinition UnsupportedResource = E(3101, ErrorKind.Validation, "Nhóm tài nguyên '{0}' không hỗ trợ dịch tự động.");
        /// <summary>{0} = field name.</summary>
        public static readonly ErrorDefinition UnsupportedField = E(3102, ErrorKind.Validation, "Trường '{0}' không được hỗ trợ dịch cho tài nguyên này.");
        public static readonly ErrorDefinition NoSourceContent = E(3103, ErrorKind.Validation, "Vui lòng cung cấp ít nhất một trường văn bản nguồn cần dịch.");
        /// <summary>{0} = max chars.</summary>
        public static readonly ErrorDefinition InputTooLarge = E(3104, ErrorKind.Validation, "Nội dung cần dịch vượt quá giới hạn cho phép ({0} ký tự).");
        public static readonly ErrorDefinition NotConfigured = E(3105, ErrorKind.ServiceUnavailable, "Dịch vụ dịch tự động chưa được cấu hình trên máy chủ.");
        public static readonly ErrorDefinition ProviderTimeout = E(3106, ErrorKind.GatewayTimeout, "Yêu cầu dịch đã quá thời gian chờ. Vui lòng thử lại hoặc nhập thủ công.");
        public static readonly ErrorDefinition ProviderFailed = E(3107, ErrorKind.BadGateway, "Không thể kết nối nhà cung cấp dịch tự động. Vui lòng thử lại hoặc nhập thủ công.");
        public static readonly ErrorDefinition IncompleteResult = E(3108, ErrorKind.BadGateway, "Kết quả dịch trả về chưa đầy đủ các trường yêu cầu. Vui lòng thử lại.");
    }
}
