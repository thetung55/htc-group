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
    }
}
