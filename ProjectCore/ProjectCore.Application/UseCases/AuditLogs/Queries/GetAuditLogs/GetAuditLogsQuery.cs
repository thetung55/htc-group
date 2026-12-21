using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Application.Dtos.Audit;

namespace ProjectCore.Application.UseCases.AuditLogs.Queries.GetAuditLogs;

public sealed record GetAuditLogsQuery : IQuery<AuditLogListResultDto>
{
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
    public Guid? UserId { get; init; }
    public string? Action { get; init; }
    public string? EntityName { get; init; }
    public string? EntityId { get; init; }
    public string? TraceId { get; init; }
    public DateTime? FromDate { get; init; }
    public DateTime? ToDate { get; init; }
    public string? Keyword { get; init; }
    public string? UserName { get; init; }
    public string? IpAddress { get; init; }
    public string? SortBy { get; init; }
    public bool SortDescending { get; init; } = true;
}
