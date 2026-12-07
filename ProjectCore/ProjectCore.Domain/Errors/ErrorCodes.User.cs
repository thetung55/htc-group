namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(1200, 1299, "Người dùng")]
    public static class User
    {
        public static readonly ErrorDefinition NotFound = E(1201, ErrorKind.NotFound, "Không tìm thấy người dùng.");
        /// <summary>{0} = email.</summary>
        public static readonly ErrorDefinition EmailExists = E(1202, ErrorKind.Conflict, "Email '{0}' đã được sử dụng.");
        /// <summary>{0} = user name.</summary>
        public static readonly ErrorDefinition UserNameExists = E(1203, ErrorKind.Conflict, "Tên đăng nhập '{0}' đã được sử dụng.");
        public static readonly ErrorDefinition MustHaveRole = E(1204, ErrorKind.BusinessRule, "Người dùng phải có ít nhất một vai trò.");
        public static readonly ErrorDefinition AlreadyHasRole = E(1205, ErrorKind.BusinessRule, "Người dùng đã có vai trò này.");
        public static readonly ErrorDefinition DoesNotHaveRole = E(1206, ErrorKind.BusinessRule, "Người dùng không có vai trò này.");
        public static readonly ErrorDefinition CannotRemoveOwnAdminRole = E(1207, ErrorKind.BusinessRule, "Bạn không thể tự bỏ vai trò quản trị viên của chính mình.");
        public static readonly ErrorDefinition LastAdmin = E(1208, ErrorKind.BusinessRule, "Hệ thống phải còn ít nhất một người dùng có vai trò quản trị viên.");
    }
}
