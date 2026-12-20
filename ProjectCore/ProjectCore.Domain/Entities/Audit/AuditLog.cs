using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Domain.Entities.Audit;

/// <summary>
/// Immutable append-only audit log entry recording data changes, admin actions and auth events.
/// </summary>
public sealed class AuditLog : IAggregateRoot
{
    public const int MaxUserNameLength = 256;
    public const int MaxEntityNameLength = 128;
    public const int MaxEntityIdLength = 128;
    public const int MaxIpAddressLength = 64;
    public const int MaxUserAgentLength = 512;
    public const int MaxRequestPathLength = 512;
    public const int MaxHttpMethodLength = 16;
    public const int MaxTraceIdLength = 128;
    public const int MaxSourceLength = 64;

    public Guid Id { get; private set; }
    public Guid? UserId { get; private set; }
    public string? UserName { get; private set; }
    public AuditActorType ActorType { get; private set; }
    /// <summary>Job, webhook or command that made the change; null for people.</summary>
    public string? Source { get; private set; }
    public AuditAction Action { get; private set; }
    public string EntityName { get; private set; } = string.Empty;
    public string? EntityId { get; private set; }
    public string? OldValues { get; private set; }
    public string? NewValues { get; private set; }
    public string? ChangedColumns { get; private set; }
    public string? IpAddress { get; private set; }
    public string? UserAgent { get; private set; }
    public string? RequestPath { get; private set; }
    public string? HttpMethod { get; private set; }
    public string? TraceId { get; private set; }
    public DateTime CreatedAt { get; private set; }

    private AuditLog() { }

    public static AuditLog Create(
        AuditAction action,
        string entityName,
        string? entityId,
        Guid? userId,
        string? userName,
        string? oldValues,
        string? newValues,
        string? changedColumns,
        string? ipAddress,
        string? userAgent,
        string? requestPath,
        string? httpMethod,
        string? traceId,
        DateTime? createdAt = null,
        AuditActorType actorType = AuditActorType.User,
        string? source = null)
    {
        return new AuditLog
        {
            Id = Guid.NewGuid(),
            Action = action,
            EntityName = Truncate(string.IsNullOrWhiteSpace(entityName) ? "Unknown" : entityName.Trim(), MaxEntityNameLength)!,
            EntityId = Truncate(entityId, MaxEntityIdLength),
            UserId = userId,
            UserName = Truncate(userName, MaxUserNameLength),
            ActorType = actorType,
            Source = Truncate(source, MaxSourceLength),
            OldValues = oldValues,
            NewValues = newValues,
            ChangedColumns = changedColumns,
            IpAddress = Truncate(ipAddress, MaxIpAddressLength),
            UserAgent = Truncate(userAgent, MaxUserAgentLength),
            RequestPath = Truncate(requestPath, MaxRequestPathLength),
            HttpMethod = Truncate(httpMethod, MaxHttpMethodLength),
            TraceId = Truncate(traceId, MaxTraceIdLength),
            CreatedAt = createdAt ?? DateTime.UtcNow,
        };
    }

    public void SetEntityId(string? entityId)
    {
        EntityId = Truncate(entityId, MaxEntityIdLength);
    }

    private static string? Truncate(string? value, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var trimmed = value.Trim();
        return trimmed.Length <= maxLength ? trimmed : trimmed[..maxLength];
    }
}
