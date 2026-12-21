namespace ProjectCore.Domain.Enums;

public enum FacebookImportStatus
{
    /// <summary>Waiting for the first attempt or the next retry.</summary>
    Pending = 1,
    Completed = 2,
    /// <summary>Every retry failed; see LastError.</summary>
    Failed = 3,
}
