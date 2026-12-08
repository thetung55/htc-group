namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(1100, 1199, "Xác thực")]
    public static class Auth
    {
        public static readonly ErrorDefinition InvalidLogin = E(1101, ErrorKind.Unauthorized, "Tên đăng nhập/email hoặc mật khẩu không đúng.");
        public static readonly ErrorDefinition Unauthenticated = E(1102, ErrorKind.Unauthorized, "Bạn chưa đăng nhập hoặc phiên đăng nhập đã hết hạn.");
        public static readonly ErrorDefinition InvalidAccessToken = E(1103, ErrorKind.Unauthorized, "Mã truy cập (access token) không hợp lệ.");
        public static readonly ErrorDefinition InvalidRefreshToken = E(1104, ErrorKind.Unauthorized, "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        /// <summary>{0} = required permission code.</summary>
        public static readonly ErrorDefinition PermissionDenied = E(1105, ErrorKind.Forbidden, "Bạn không có quyền thực hiện thao tác này ({0}).");
        public static readonly ErrorDefinition InvalidResetToken = E(1106, ErrorKind.BusinessRule, "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu liên kết mới.");
        public static readonly ErrorDefinition WrongCurrentPassword = E(1107, ErrorKind.BusinessRule, "Mật khẩu hiện tại không đúng.");
        public static readonly ErrorDefinition SamePassword = E(1108, ErrorKind.BusinessRule, "Mật khẩu mới phải khác mật khẩu hiện tại.");
        public static readonly ErrorDefinition RegistrationDisabled = E(1109, ErrorKind.Forbidden, "Chức năng đăng ký tài khoản đang tạm tắt.");
    }
}
