using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.Interfaces;

/// <summary>
/// Persists explicit authentication and security audit events (Login, LoginFailed, Logout, ChangePassword, ResetPassword).
/// </summary>
public interface IAuditLogger
{
    Task LogAuthEventAsync(
        AuditAction action,
        Guid? userId,
        string? userName,
        object? metadata = null,
        CancellationToken cancellationToken = default);
}
