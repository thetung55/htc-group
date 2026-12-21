using Microsoft.EntityFrameworkCore;
using ProjectCore.Domain.Entities.Audit;
using ProjectCore.Domain.Interfaces.AuditRepository;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Infrastructure.Repositories.Content;

namespace ProjectCore.Infrastructure.Repositories;

public sealed class AuditLogRepository(ApplicationDbContext context) : IAuditLogRepository
{
    public async Task<(IReadOnlyList<AuditLog> Items, int TotalCount)> GetPagedAsync(
        AuditLogFilter filter,
        CancellationToken cancellationToken = default)
    {
        var page = Math.Max(1, filter.Page);
        var pageSize = Math.Clamp(filter.PageSize <= 0 ? 20 : filter.PageSize, 1, 100);

        IQueryable<AuditLog> query = context.AuditLogs.AsNoTracking();

        if (filter.UserId.HasValue)
            query = query.Where(x => x.UserId == filter.UserId.Value);

        if (filter.Action.HasValue)
            query = query.Where(x => x.Action == filter.Action.Value);

        if (!string.IsNullOrWhiteSpace(filter.EntityName))
        {
            var entityName = filter.EntityName.Trim();
            query = query.Where(x => x.EntityName == entityName);
        }

        if (!string.IsNullOrWhiteSpace(filter.EntityId))
        {
            var entityId = filter.EntityId.Trim();
            query = query.Where(x => x.EntityId == entityId);
        }

        if (!string.IsNullOrWhiteSpace(filter.TraceId))
        {
            var traceId = filter.TraceId.Trim();
            query = query.Where(x => x.TraceId == traceId);
        }

        if (!string.IsNullOrWhiteSpace(filter.UserName))
        {
            var userName = SearchPattern.Contains(filter.UserName.Trim());
            query = query.Where(x => x.UserName != null && EF.Functions.ILike(x.UserName, userName));
        }

        if (!string.IsNullOrWhiteSpace(filter.IpAddress))
        {
            var ipAddress = SearchPattern.Contains(filter.IpAddress.Trim());
            query = query.Where(x => x.IpAddress != null && EF.Functions.ILike(x.IpAddress, ipAddress));
        }

        if (filter.FromDate.HasValue)
        {
            var from = filter.FromDate.Value.Kind == DateTimeKind.Utc
                ? filter.FromDate.Value
                : filter.FromDate.Value.ToUniversalTime();
            query = query.Where(x => x.CreatedAt >= from);
        }

        if (filter.ToDate.HasValue)
        {
            var to = filter.ToDate.Value.Kind == DateTimeKind.Utc
                ? filter.ToDate.Value
                : filter.ToDate.Value.ToUniversalTime();
            query = query.Where(x => x.CreatedAt <= to);
        }

        if (!string.IsNullOrWhiteSpace(filter.Keyword))
        {
            var pattern = SearchPattern.Contains(filter.Keyword);
            query = query.Where(x =>
                (x.UserName != null && EF.Functions.ILike(x.UserName, pattern))
                || EF.Functions.ILike(x.EntityName, pattern)
                || (x.EntityId != null && EF.Functions.ILike(x.EntityId, pattern))
                || (x.RequestPath != null && EF.Functions.ILike(x.RequestPath, pattern))
                || (x.IpAddress != null && EF.Functions.ILike(x.IpAddress, pattern)));
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var desc = filter.SortDescending;
        var sorted = filter.SortBy switch
        {
            "CreatedAt" => query.OrderByKey(x => x.CreatedAt, desc),
            "UserName" => query.OrderByKey(x => x.UserName, desc, x => x.UserName == null),
            "Action" => query.OrderByKey(x => x.Action, desc),
            "EntityName" => query.OrderByKey(x => x.EntityName, desc),
            "IpAddress" => query.OrderByKey(x => x.IpAddress, desc, x => x.IpAddress == null),
            _ => query.OrderByDescending(x => x.CreatedAt),
        };
        var items = await sorted
            .ThenByDescending(x => x.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return (items, totalCount);
    }

    public Task<AuditLog?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => context.AuditLogs.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public async Task<IReadOnlyList<AuditLog>> GetByTraceIdAsync(
        string traceId,
        Guid excludeId,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(traceId)) return [];
        return await context.AuditLogs.AsNoTracking()
            .Where(x => x.TraceId == traceId && x.Id != excludeId)
            .OrderBy(x => x.CreatedAt)
            .Take(50)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<string>> GetDistinctEntityNamesAsync(
        CancellationToken cancellationToken = default)
    {
        return await context.AuditLogs.AsNoTracking()
            .Select(x => x.EntityName)
            .Distinct()
            .OrderBy(x => x)
            .ToListAsync(cancellationToken);
    }
}
