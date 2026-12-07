namespace ProjectCore.Domain.Errors;

public static partial class ErrorCodes
{
    [ErrorRange(2600, 2699, "Video")]
    public static class Video
    {
        public static readonly ErrorDefinition NotFound = E(2601, ErrorKind.NotFound, "Không tìm thấy video.");
    }
}
