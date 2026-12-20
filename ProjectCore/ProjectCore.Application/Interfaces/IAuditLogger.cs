using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.Interfaces;

/// <summary>
/// Persists audit events that are not data changes: authentication, admin actions and command runs.
/// </summary>
public interface IAuditLogger
{
    Task LogAuthEventAsync(
        AuditAction action,
        Guid? userId,
        string? userName,
        object? metadata = null,
        CancellationToken cancellationToken = default);

    /// <summary>An admin request that failed, or succeeded without changing audited data. Never pass the request body.</summary>
    Task LogAdminActionAsync(
        string module,
        string actionName,
        string? entityId,
        bool succeeded,
        int statusCode,
        int? errorCode,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Summary of the current <see cref="Auditing.AuditScope"/>: number of changes per entity, read by trace id.
    /// Nothing is stored for a successful run that changed nothing.
    /// </summary>
    Task LogRunAsync(bool succeeded, CancellationToken cancellationToken = default);
}
