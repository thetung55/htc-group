using System.Text.Encodings.Web;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ProjectCore.Application.Auditing;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Entities.Audit;
using ProjectCore.Domain.Enums;
using ProjectCore.Infrastructure.Persistence;

namespace ProjectCore.Infrastructure.Services;

public sealed class AuditLogger(
    ApplicationDbContext dbContext,
    ICurrentUserContext? currentUser = null) : IAuditLogger
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        WriteIndented = false,
    };

    public Task LogAuthEventAsync(
        AuditAction action,
        Guid? userId,
        string? userName,
        object? metadata = null,
        CancellationToken cancellationToken = default)
    {
        var actorId = userId ?? currentUser?.UserId;
        return SaveAsync(action, "Auth", userId?.ToString(), actorId, userName ?? currentUser?.UserName,
            actorId is null ? AuditActorType.Guest : AuditActorType.User, source: null, metadata, cancellationToken);
    }

    public Task LogAdminActionAsync(
        string module,
        string actionName,
        string? entityId,
        bool succeeded,
        int statusCode,
        int? errorCode,
        CancellationToken cancellationToken = default)
        => SaveAsync(
            succeeded ? AuditAction.ActionExecuted : AuditAction.ActionFailed, module, entityId,
            currentUser?.UserId, currentUser?.UserName, AuditActorType.User, source: null,
            new { Action = $"{module}.{actionName}", StatusCode = statusCode, ErrorCode = errorCode }, cancellationToken);

    public async Task LogRunAsync(bool succeeded, CancellationToken cancellationToken = default)
    {
        if (AuditScope.Current is not { } run) return;

        // Read back instead of counting while saving: a rolled-back transaction leaves no rows.
        var traceId = currentUser?.TraceId;
        var changes = traceId is null
            ? []
            : await dbContext.AuditLogs.AsNoTracking()
                .Where(x => x.TraceId == traceId)
                .GroupBy(x => new { x.EntityName, x.Action })
                .Select(g => new { g.Key.EntityName, g.Key.Action, Count = g.Count() })
                .ToListAsync(cancellationToken);
        if (succeeded && changes.Count == 0) return;

        await SaveAsync(
            succeeded ? AuditAction.ActionExecuted : AuditAction.ActionFailed, "Command", run.Source,
            userId: null, userName: null, run.ActorType, run.Source,
            new
            {
                Changes = changes
                    .OrderBy(c => c.EntityName, StringComparer.Ordinal)
                    .ThenBy(c => c.Action)
                    .ToDictionary(c => $"{c.EntityName}.{c.Action}", c => c.Count),
            },
            cancellationToken);
    }

    private async Task SaveAsync(
        AuditAction action,
        string entityName,
        string? entityId,
        Guid? userId,
        string? userName,
        AuditActorType actorType,
        string? source,
        object? metadata,
        CancellationToken cancellationToken)
    {
        var newValues = metadata is null ? null : JsonSerializer.Serialize(metadata, JsonOptions);

        var entry = AuditLog.Create(
            action: action,
            entityName: entityName,
            entityId: entityId,
            userId: userId,
            userName: userName,
            oldValues: null,
            newValues: newValues,
            changedColumns: null,
            ipAddress: currentUser?.IpAddress,
            userAgent: currentUser?.UserAgent,
            requestPath: currentUser?.RequestPath,
            httpMethod: currentUser?.HttpMethod,
            traceId: currentUser?.TraceId,
            actorType: actorType,
            source: source);

        dbContext.AuditLogs.Add(entry);
        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
