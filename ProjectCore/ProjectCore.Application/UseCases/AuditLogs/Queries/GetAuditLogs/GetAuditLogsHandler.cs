using ProjectCore.Application.Abstractions.Messaging;
using System.Text.Json;
using MediatR;
using ProjectCore.Application.Dtos.Audit;
using ProjectCore.Domain.Entities.Audit;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Interfaces.AuditRepository;

namespace ProjectCore.Application.UseCases.AuditLogs.Queries.GetAuditLogs;

public sealed class GetAuditLogsHandler(IAuditLogRepository repository)
    : IQueryHandler<GetAuditLogsQuery, AuditLogListResultDto>
{
    public async Task<AuditLogListResultDto> Handle(GetAuditLogsQuery request, CancellationToken cancellationToken)
    {
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize <= 0 ? 20 : request.PageSize, 1, 100);

        // Unknown action or actor filter: return empty result cleanly instead of 500.
        if (!TryParseFilter<AuditAction>(request.Action, out var parsedAction)
            || !TryParseFilter<AuditActorType>(request.ActorType, out var parsedActorType))
        {
            return new AuditLogListResultDto
            {
                Items = [],
                TotalCount = 0,
                Page = page,
                PageSize = pageSize,
                EntityNames = await repository.GetDistinctEntityNamesAsync(cancellationToken),
            };
        }

        var (items, totalCount) = await repository.GetPagedAsync(new AuditLogFilter
        {
            Page = page,
            PageSize = pageSize,
            UserId = request.UserId,
            Action = parsedAction,
            ActorType = parsedActorType,
            EntityName = request.EntityName,
            EntityId = request.EntityId,
            TraceId = request.TraceId,
            FromDate = request.FromDate,
            ToDate = request.ToDate,
            Keyword = request.Keyword,
        }, cancellationToken);

        var entityNames = await repository.GetDistinctEntityNamesAsync(cancellationToken);

        return new AuditLogListResultDto
        {
            Items = items.Select(MapSummary).ToList(),
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
            EntityNames = entityNames,
        };
    }

    /// <summary>Blank means no filter; false when the text names no value of the enum.</summary>
    private static bool TryParseFilter<TEnum>(string? text, out TEnum? value) where TEnum : struct, Enum
    {
        value = null;
        if (string.IsNullOrWhiteSpace(text)) return true;
        if (!Enum.TryParse<TEnum>(text.Trim(), ignoreCase: true, out var parsed)) return false;
        value = parsed;
        return true;
    }

    internal static AuditLogSummaryDto MapSummary(AuditLog log) => new()
    {
        Id = log.Id,
        UserId = log.UserId,
        UserName = log.UserName,
        ActorType = log.ActorType.ToString(),
        Source = log.Source,
        Action = log.Action.ToString(),
        EntityName = log.EntityName,
        EntityId = log.EntityId,
        ChangedColumns = ParseChangedColumns(log.ChangedColumns),
        IpAddress = log.IpAddress,
        RequestPath = log.RequestPath,
        HttpMethod = log.HttpMethod,
        TraceId = log.TraceId,
        CreatedAt = log.CreatedAt,
    };

    internal static IReadOnlyList<string> ParseChangedColumns(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return [];
        try
        {
            return JsonSerializer.Deserialize<List<string>>(json) ?? [];
        }
        catch
        {
            return [];
        }
    }
}
