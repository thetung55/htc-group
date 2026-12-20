using ProjectCore.Application.Abstractions.Messaging;
using System.Text.Json;
using MediatR;
using ProjectCore.Application.Dtos.Audit;
using ProjectCore.Application.UseCases.AuditLogs.Queries.GetAuditLogs;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.AuditRepository;

namespace ProjectCore.Application.UseCases.AuditLogs.Queries.GetAuditLogById;

public sealed class GetAuditLogByIdHandler(IAuditLogRepository repository)
    : IQueryHandler<GetAuditLogByIdQuery, AuditLogDetailDto>
{
    public async Task<AuditLogDetailDto> Handle(GetAuditLogByIdQuery request, CancellationToken cancellationToken)
    {
        var log = await repository.GetByIdAsync(request.Id, cancellationToken)
            ?? throw new ContentNotFoundException(ErrorCodes.Audit.NotFound);

        var related = string.IsNullOrWhiteSpace(log.TraceId)
            ? []
            : await repository.GetByTraceIdAsync(log.TraceId, log.Id, cancellationToken);

        return new AuditLogDetailDto
        {
            Id = log.Id,
            UserId = log.UserId,
            UserName = log.UserName,
            ActorType = log.ActorType.ToString(),
            Source = log.Source,
            Action = log.Action.ToString(),
            EntityName = log.EntityName,
            EntityId = log.EntityId,
            OldValues = ParseJsonObject(log.OldValues),
            NewValues = ParseJsonObject(log.NewValues),
            ChangedColumns = GetAuditLogsHandler.ParseChangedColumns(log.ChangedColumns),
            IpAddress = log.IpAddress,
            UserAgent = log.UserAgent,
            RequestPath = log.RequestPath,
            HttpMethod = log.HttpMethod,
            TraceId = log.TraceId,
            CreatedAt = log.CreatedAt,
            RelatedLogs = related.Select(GetAuditLogsHandler.MapSummary).ToList(),
        };
    }

    private static Dictionary<string, JsonElement>? ParseJsonObject(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return null;
        try
        {
            return JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(json);
        }
        catch
        {
            return null;
        }
    }
}
