namespace ProjectCore.Infrastructure.Services;

public sealed class AuditLogCleanupOptions
{
    public const string SectionName = "AuditLog";

    /// <summary>Audit rows older than this many days are deleted. 0 keeps everything.</summary>
    public int RetentionDays { get; set; } = 180;

    /// <summary>Stops startup on a value that would delete recent rows or overflow the date.</summary>
    public AuditLogCleanupOptions EnsureValid() => RetentionDays is >= 0 and <= 36_500
        ? this
        : throw new InvalidOperationException($"{SectionName}:RetentionDays must be between 0 and 36500, but is {RetentionDays}.");
}
