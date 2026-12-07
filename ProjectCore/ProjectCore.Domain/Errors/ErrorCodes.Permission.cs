namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(1400, 1499, "Quyền")]
    public static class Permission
    {
        /// <summary>{0} = missing permission ids.</summary>
        public static readonly ErrorDefinition NotFound = E(1401, ErrorKind.Validation, "Không tìm thấy quyền: {0}.");
    }
}
