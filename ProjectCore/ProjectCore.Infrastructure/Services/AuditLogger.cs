using System.Text.Encodings.Web;
using System.Text.Json;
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

    public async Task LogAuthEventAsync(
        AuditAction action,
        Guid? userId,
        string? userName,
        object? metadata = null,
        CancellationToken cancellationToken = default)
    {
        var newValues = metadata is null ? null : JsonSerializer.Serialize(metadata, JsonOptions);

        var entry = AuditLog.Create(
            action: action,
            entityName: "Auth",
            entityId: userId?.ToString(),
            userId: userId ?? currentUser?.UserId,
            userName: userName ?? currentUser?.UserName,
            oldValues: null,
            newValues: newValues,
            changedColumns: null,
            ipAddress: currentUser?.IpAddress,
            userAgent: currentUser?.UserAgent,
            requestPath: currentUser?.RequestPath,
            httpMethod: currentUser?.HttpMethod,
            traceId: currentUser?.TraceId);

        dbContext.AuditLogs.Add(entry);
        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
