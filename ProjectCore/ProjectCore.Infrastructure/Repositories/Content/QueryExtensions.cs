using ProjectCore.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Interfaces;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Domain.ValueObjects.Content;

namespace ProjectCore.Infrastructure.Repositories.Content;

internal static class QueryExtensions
{
    public static IQueryable<T> WherePublished<T>(this IQueryable<T> query) where T : PublishableEntity
    {
        var now = DateTime.UtcNow;
        return query.Where(x => x.PublishStatus == PublishStatus.Published && x.PublishedAt <= now);
    }

    public static IQueryable<T> ApplyPublishFilters<T>(this IQueryable<T> query, PublishableSearch search) where T : PublishableEntity
    {
        if (search.PublishedOnly) query = query.WherePublished();
        if (search.PublishStatus is { } status) query = query.Where(x => x.PublishStatus == status);
        return query;
    }

    /// <summary>Parses a slug from user input; invalid → null (the caller returns an empty result).</summary>
    public static Slug? TryParseSlug(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        try { return new Slug(value); }
        catch (DomainValidationException) { return null; }
    }

    public static async Task<(List<T> Data, int TotalCount)> PageAsync<T>(this IQueryable<T> query, SearchBase search,
        CancellationToken cancellationToken)
    {
        var total = await query.CountAsync(cancellationToken);
        var page = Math.Max(1, search.Page);
        var size = Math.Max(1, search.PageSize);
        var data = await query.Skip((page - 1) * size).Take(size).ToListAsync(cancellationToken);
        return (data, total);
    }

    /// <summary>Common sort keys for publishable content; default = newest created first.</summary>
    public static IOrderedQueryable<T> SortPublishable<T>(this IQueryable<T> query, SearchBase search) where T : PublishableEntity
    {
        var desc = search.SortDescending;
        IOrderedQueryable<T> ordered = search.SortBy switch
        {
            "PublishedAt" => desc ? query.OrderByDescending(x => x.PublishedAt) : query.OrderBy(x => x.PublishedAt),
            "UpdatedDate" => desc ? query.OrderByDescending(x => x.UpdatedDate ?? x.CreatedDate) : query.OrderBy(x => x.UpdatedDate ?? x.CreatedDate),
            "CreatedDate" => desc ? query.OrderByDescending(x => x.CreatedDate) : query.OrderBy(x => x.CreatedDate),
            _ => query.OrderByDescending(x => x.CreatedDate),
        };
        return ordered.ThenBy(x => x.Id);
    }
}
