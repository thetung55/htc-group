using System.Text.Json;

namespace ProjectCore.Application.Dtos.Audit;

public sealed record AuditLogSummaryDto
{
    public Guid Id { get; init; }
    public Guid? UserId { get; init; }
    public string? UserName { get; init; }
    public string ActorType { get; init; } = string.Empty;
    public string? Source { get; init; }
    public string Action { get; init; } = string.Empty;
    public string EntityName { get; init; } = string.Empty;
    public string? EntityId { get; init; }
    public IReadOnlyList<string> ChangedColumns { get; init; } = [];
    public string? IpAddress { get; init; }
    public string? RequestPath { get; init; }
    public string? HttpMethod { get; init; }
    public string? TraceId { get; init; }
    public DateTime CreatedAt { get; init; }
}

public sealed record AuditLogListResultDto
{
    public IReadOnlyList<AuditLogSummaryDto> Items { get; init; } = [];
    public int TotalCount { get; init; }
    public int Page { get; init; }
    public int PageSize { get; init; }
    public IReadOnlyList<string> EntityNames { get; init; } = [];
}

public sealed record AuditLogDetailDto
{
    public Guid Id { get; init; }
    public Guid? UserId { get; init; }
    public string? UserName { get; init; }
    public string ActorType { get; init; } = string.Empty;
    public string? Source { get; init; }
    public string Action { get; init; } = string.Empty;
    public string EntityName { get; init; } = string.Empty;
    public string? EntityId { get; init; }
    public Dictionary<string, JsonElement>? OldValues { get; init; }
    public Dictionary<string, JsonElement>? NewValues { get; init; }
    public IReadOnlyList<string> ChangedColumns { get; init; } = [];
    public string? IpAddress { get; init; }
    public string? UserAgent { get; init; }
    public string? RequestPath { get; init; }
    public string? HttpMethod { get; init; }
    public string? TraceId { get; init; }
    public DateTime CreatedAt { get; init; }
    public IReadOnlyList<AuditLogSummaryDto> RelatedLogs { get; init; } = [];
}
