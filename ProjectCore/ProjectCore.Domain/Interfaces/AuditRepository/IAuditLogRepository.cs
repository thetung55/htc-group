using ProjectCore.Domain.Entities.Audit;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Domain.Interfaces.AuditRepository;

public sealed record AuditLogFilter
{
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
    public Guid? UserId { get; init; }
    public AuditAction? Action { get; init; }
    public AuditActorType? ActorType { get; init; }
    public string? EntityName { get; init; }
    public string? EntityId { get; init; }
    public string? TraceId { get; init; }
    public DateTime? FromDate { get; init; }
    public DateTime? ToDate { get; init; }
    public string? Keyword { get; init; }
}

public interface IAuditLogRepository
{
    Task<(IReadOnlyList<AuditLog> Items, int TotalCount)> GetPagedAsync(
        AuditLogFilter filter,
        CancellationToken cancellationToken = default);

    Task<AuditLog?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<AuditLog>> GetByTraceIdAsync(
        string traceId,
        Guid excludeId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<string>> GetDistinctEntityNamesAsync(
        CancellationToken cancellationToken = default);

    /// <summary>Deletes at most <paramref name="batchSize"/> of the oldest rows created before <paramref name="cutoff"/>.</summary>
    Task<int> DeleteOlderThanAsync(DateTime cutoff, int batchSize, CancellationToken cancellationToken = default);
}
