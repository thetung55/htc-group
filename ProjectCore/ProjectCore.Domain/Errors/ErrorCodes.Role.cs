namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(1300, 1399, "Vai trò")]
    public static class Role
    {
        public static readonly ErrorDefinition NotFound = E(1301, ErrorKind.NotFound, "Không tìm thấy vai trò.");
        /// <summary>{0} = role name.</summary>
        public static readonly ErrorDefinition NameExists = E(1302, ErrorKind.Conflict, "Vai trò '{0}' đã tồn tại.");
        /// <summary>{0} = role name.</summary>
        public static readonly ErrorDefinition InUse = E(1303, ErrorKind.BusinessRule, "Vai trò '{0}' đang được gán cho người dùng nên không thể xóa.");
        public static readonly ErrorDefinition AdminCannotBeDeleted = E(1304, ErrorKind.BusinessRule, "Không thể xóa vai trò quản trị viên.");
        public static readonly ErrorDefinition AdminLocked = E(1305, ErrorKind.BusinessRule, "Vai trò quản trị viên luôn có toàn quyền nên không thể sửa tên, mô tả hoặc quyền.");
    }
}
