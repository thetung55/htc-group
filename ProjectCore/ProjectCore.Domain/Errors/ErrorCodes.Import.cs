namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    /// <summary>One-off import of the legacy website export.</summary>
    [ErrorRange(2800, 2899, "Nhập dữ liệu")]
    public static class Import
    {
        /// <summary>{0} = folder.</summary>
        public static readonly ErrorDefinition FolderNotFound = E(2801, ErrorKind.Validation, "Không tìm thấy thư mục dữ liệu '{0}'.");
        /// <summary>{0} = file.</summary>
        public static readonly ErrorDefinition FileNotFound = E(2802, ErrorKind.Validation, "Không tìm thấy tệp dữ liệu '{0}'.");
        /// <summary>{0} = file.</summary>
        public static readonly ErrorDefinition FileEmpty = E(2803, ErrorKind.Validation, "Tệp dữ liệu '{0}' rỗng.");
    }
}
