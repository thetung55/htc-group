using System.Linq.Expressions;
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
        if (search.PublishedFrom is { } publishedFrom)
        {
            var fromUtc = publishedFrom.AsUtc();
            query = query.Where(x => x.PublishedAt >= fromUtc);
        }
        if (search.PublishedTo is { } publishedTo)
        {
            var toUtc = publishedTo.AsUtc();
            query = query.Where(x => x.PublishedAt <= toUtc);
        }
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

    /// <summary>timestamptz parameters must be UTC; values without a time zone are taken as server local time.</summary>
    public static DateTime AsUtc(this DateTime value) => value.Kind == DateTimeKind.Utc ? value : value.ToUniversalTime();

    /// <summary>Orders by a key; pass isNull to keep empty values last in both directions (PostgreSQL puts them first when descending).</summary>
    public static IOrderedQueryable<T> OrderByKey<T, TKey>(this IQueryable<T> query, Expression<Func<T, TKey>> key, bool descending,
        Expression<Func<T, bool>>? isNull = null)
    {
        if (isNull is null) return descending ? query.OrderByDescending(key) : query.OrderBy(key);
        var nullsLast = query.OrderBy(isNull);
        return descending ? nullsLast.ThenByDescending(key) : nullsLast.ThenBy(key);
    }

    /// <summary>Common sort keys for publishable content; default = newest created first.</summary>
    public static IOrderedQueryable<T> SortPublishable<T>(this IQueryable<T> query, SearchBase search) where T : PublishableEntity
    {
        var desc = search.SortDescending;
        IOrderedQueryable<T> ordered = search.SortBy switch
        {
            // Public lists have no empty PublishedAt; admin lists keep never-published drafts last.
            "PublishedAt" => query.OrderByKey(x => x.PublishedAt, desc, search is PublishableSearch { PublishedOnly: true } ? null : x => x.PublishedAt == null),
            "PublishStatus" => query.OrderByKey(x => x.PublishStatus, desc),
            "UpdatedDate" => desc ? query.OrderByDescending(x => x.UpdatedDate ?? x.CreatedDate) : query.OrderBy(x => x.UpdatedDate ?? x.CreatedDate),
            "CreatedDate" => desc ? query.OrderByDescending(x => x.CreatedDate) : query.OrderBy(x => x.CreatedDate),
            _ => query.OrderByDescending(x => x.CreatedDate),
        };
        return ordered.ThenBy(x => x.Id);
    }
}
