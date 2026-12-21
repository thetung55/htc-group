using Microsoft.EntityFrameworkCore;
using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Infrastructure.Persistence;

namespace ProjectCore.Infrastructure.Repositories.Content;

public sealed class ProjectRepository(ApplicationDbContext context, IDateTimeProvider dateTimeProvider) : IProjectRepository
{
    private IQueryable<Project> Full => context.Projects
        .Include(x => x.CoverMedia)
        .Include(x => x.ProjectType)
        .Include(x => x.ProjectAreaRange)
        .AsSplitQuery();

    public Task<Project?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => Full.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<Project?> GetBySlugAsync(Slug slug, bool publishedOnly, CancellationToken cancellationToken = default)
        => (publishedOnly ? Full.WherePublished() : Full).FirstOrDefaultAsync(x => x.Slug == slug, cancellationToken);

    public Task<Project?> GetByLegacyIdAsync(int legacyId, CancellationToken cancellationToken = default)
        => context.Projects.FirstOrDefaultAsync(x => x.LegacyId == legacyId, cancellationToken);

    public Task<bool> ExistsBySlugAsync(Slug slug, Guid? excludeId = null, CancellationToken cancellationToken = default)
        => context.Projects.AnyAsync(x => x.Slug == slug && (excludeId == null || x.Id != excludeId), cancellationToken);

    public Task<bool> IsLegacySlugReservedAsync(Slug slug, CancellationToken cancellationToken = default)
        => context.ProjectLegacySlugs.AnyAsync(x => x.Slug == slug, cancellationToken);

    public async Task<string?> GetPublishedSlugByLegacySlugAsync(Slug legacySlug, CancellationToken cancellationToken = default)
    {
        var now = dateTimeProvider.UtcNow;
        var slug = await context.ProjectLegacySlugs
            .AsNoTracking()
            .Where(x => x.Slug == legacySlug
                        && x.Project != null
                        && x.Project.PublishStatus == PublishStatus.Published
                        && x.Project.PublishedAt <= now)
            .Select(x => x.Project!.Slug)
            .FirstOrDefaultAsync(cancellationToken);
        return slug?.Value;
    }

    public async Task<(IEnumerable<Project> Data, int TotalCount)> GetDataAsync(ProjectSearch search, CancellationToken cancellationToken = default)
    {
        var query = Full.AsNoTracking().ApplyPublishFilters(search);
        if (search.Kind is { } kind) query = query.Where(x => x.Kind == kind);
        if (search.ProjectTypeId is { } projectTypeId) query = query.Where(x => x.ProjectTypeId == projectTypeId);
        if (search.ProjectAreaRangeId is { } areaRangeId && search.MinSqm is { } minSqm && search.MaxSqm is { } maxSqm)
        {
            query = query.Where(x =>
                x.ProjectAreaRangeId == areaRangeId
                || (x.ProjectAreaRangeId == null && x.AreaSqm.HasValue && x.AreaSqm.Value >= minSqm && x.AreaSqm.Value <= maxSqm));
        }
        else if (search.ProjectAreaRangeId is { } onlyRangeId)
        {
            query = query.Where(x => x.ProjectAreaRangeId == onlyRangeId);
        }
        else if (search.MinSqm is { } minOnly && search.MaxSqm is { } maxOnly)
        {
            query = query.Where(x => x.AreaSqm.HasValue && x.AreaSqm.Value >= minOnly && x.AreaSqm.Value <= maxOnly);
        }
        if (!string.IsNullOrWhiteSpace(search.Title))
        {
            var title = SearchPattern.Contains(search.Title.Trim());
            query = query.Where(x => EF.Functions.ILike(x.Title, title));
        }
        if (search.ViewsFrom is { } viewsFrom) query = query.Where(x => x.ViewCount >= viewsFrom);
        if (search.ViewsTo is { } viewsTo) query = query.Where(x => x.ViewCount <= viewsTo);
        if (search.AreaFrom is { } areaFrom) query = query.Where(x => x.AreaSqm >= areaFrom);
        if (search.AreaTo is { } areaTo) query = query.Where(x => x.AreaSqm <= areaTo);
        if (!string.IsNullOrWhiteSpace(search.Keyword))
        {
            var k = SearchPattern.Contains(search.Keyword.Trim());
            if (string.Equals(search.SearchLocale, "en", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(x => EF.Functions.ILike(x.TitleEn ?? x.Title, k)
                                         || ((x.ExcerptEn ?? x.Excerpt) != null && EF.Functions.ILike((x.ExcerptEn ?? x.Excerpt)!, k))
                                         || ((x.ContentHtmlEn ?? x.ContentHtml) != null && EF.Functions.ILike((x.ContentHtmlEn ?? x.ContentHtml)!, k)));
            }
            else
            {
                query = query.Where(x => EF.Functions.ILike(x.Title, k)
                                         || (x.Excerpt != null && EF.Functions.ILike(x.Excerpt, k))
                                         || (x.ContentHtml != null && EF.Functions.ILike(x.ContentHtml, k)));
            }
        }

        var desc = search.SortDescending;
        IQueryable<Project> sorted = search.SortBy switch
        {
            "Title" => query.OrderByKey(x => x.Title, desc).ThenBy(x => x.Id),
            "Kind" => query.OrderByKey(x => x.Kind, desc).ThenBy(x => x.Id),
            "ProjectType" => query.OrderByKey(x => x.ProjectType!.Name, desc, x => x.ProjectTypeId == null).ThenBy(x => x.Id),
            "AreaSqm" => query.OrderByKey(x => x.AreaSqm, desc, x => x.AreaSqm == null).ThenBy(x => x.Id),
            "ViewCount" => query.OrderByKey(x => x.ViewCount, desc).ThenBy(x => x.Id),
            _ => query.SortPublishable(search),
        };

        var (data, total) = await sorted.PageAsync(search, cancellationToken);
        return (data, total);
    }

    public async Task<(Project? Previous, Project? Next)> GetAdjacentAsync(Project project, CancellationToken cancellationToken = default)
    {
        if (project.PublishedAt is not { } at) return (null, null);
        var published = context.Projects.AsNoTracking().WherePublished().Where(x => x.Id != project.Id);
        var previous = await published.Where(x => x.PublishedAt < at || (x.PublishedAt == at && x.Id.CompareTo(project.Id) > 0))
            .OrderByDescending(x => x.PublishedAt).ThenBy(x => x.Id).FirstOrDefaultAsync(cancellationToken);
        var next = await published.Where(x => x.PublishedAt > at || (x.PublishedAt == at && x.Id.CompareTo(project.Id) < 0))
            .OrderBy(x => x.PublishedAt).ThenByDescending(x => x.Id).FirstOrDefaultAsync(cancellationToken);
        return (previous, next);
    }

    public async Task AddAsync(Project project, CancellationToken cancellationToken = default)
        => await context.Projects.AddAsync(project, cancellationToken);

    public void Remove(Project project) => context.Projects.Remove(project);
}

public sealed class ProjectTypeRepository(ApplicationDbContext context) : IProjectTypeRepository
{
    public Task<ProjectType?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => context.ProjectTypes.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<ProjectType?> GetBySlugAsync(Slug slug, bool activeOnly = false, CancellationToken cancellationToken = default)
    {
        var query = context.ProjectTypes.AsNoTracking();
        if (activeOnly) query = query.Where(x => x.IsActive);
        return query.FirstOrDefaultAsync(x => x.Slug == slug, cancellationToken);
    }

    public Task<bool> ExistsBySlugAsync(Slug slug, Guid? excludeId = null, CancellationToken cancellationToken = default)
        => context.ProjectTypes.AnyAsync(x => x.Slug == slug && (excludeId == null || x.Id != excludeId), cancellationToken);

    public async Task<IReadOnlyList<ProjectType>> GetAllAsync(bool activeOnly = false, CancellationToken cancellationToken = default)
    {
        var query = context.ProjectTypes.AsNoTracking();
        if (activeOnly) query = query.Where(x => x.IsActive);
        return await query.OrderBy(x => x.SortOrder).ThenBy(x => x.Id).ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<(ProjectType Type, int ProjectCount, int AreaRangeCount)>> GetAllWithCountsAsync(CancellationToken cancellationToken = default)
    {
        var types = await context.ProjectTypes.AsNoTracking().OrderBy(x => x.SortOrder).ThenBy(x => x.Id).ToListAsync(cancellationToken);
        var projectCounts = await context.Projects.AsNoTracking()
            .Where(x => x.ProjectTypeId != null)
            .GroupBy(x => x.ProjectTypeId!.Value)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count, cancellationToken);
        var rangeCounts = await context.ProjectAreaRanges.AsNoTracking()
            .GroupBy(x => x.ProjectTypeId)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count, cancellationToken);
        return types.Select(t => (t, projectCounts.GetValueOrDefault(t.Id), rangeCounts.GetValueOrDefault(t.Id))).ToList();
    }

    public async Task<bool> IsInUseAsync(Guid id, CancellationToken cancellationToken = default)
        => await context.Projects.AnyAsync(x => x.ProjectTypeId == id, cancellationToken)
           || await context.ProjectAreaRanges.AnyAsync(x => x.ProjectTypeId == id, cancellationToken);

    public async Task AddAsync(ProjectType projectType, CancellationToken cancellationToken = default)
        => await context.ProjectTypes.AddAsync(projectType, cancellationToken);

    public void Remove(ProjectType projectType) => context.ProjectTypes.Remove(projectType);
}

public sealed class ProjectAreaRangeRepository(ApplicationDbContext context) : IProjectAreaRangeRepository
{
    public Task<ProjectAreaRange?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => context.ProjectAreaRanges.Include(x => x.ProjectType).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public async Task<IReadOnlyList<ProjectAreaRange>> GetAllAsync(Guid? projectTypeId = null, bool activeOnly = false, CancellationToken cancellationToken = default)
    {
        var query = context.ProjectAreaRanges.AsNoTracking().Include(x => x.ProjectType).AsQueryable();
        if (projectTypeId is { } tid) query = query.Where(x => x.ProjectTypeId == tid);
        if (activeOnly) query = query.Where(x => x.IsActive);
        return await query
            .OrderBy(x => x.ProjectType!.SortOrder)
            .ThenBy(x => x.SortOrder)
            .ThenBy(x => x.MinSqm)
            .ThenBy(x => x.Id)
            .ToListAsync(cancellationToken);
    }

    public async Task AddAsync(ProjectAreaRange areaRange, CancellationToken cancellationToken = default)
        => await context.ProjectAreaRanges.AddAsync(areaRange, cancellationToken);

    public void Remove(ProjectAreaRange areaRange) => context.ProjectAreaRanges.Remove(areaRange);
}

public sealed class ProjectMigrationStore(ApplicationDbContext context) : IProjectMigrationStore
{
    public async Task<IReadOnlyList<Post>> GetLegacyProjectPostsAsync(CancellationToken cancellationToken = default)
        => await context.Posts
            .AsNoTracking()
            .Include(x => x.Categories)
            .Where(x => x.Type == PostType.Project || x.Type == PostType.Design)
            .OrderBy(x => x.CreatedDate)
            .ThenBy(x => x.Id)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Project>> GetAllProjectsWithMappingsAsync(CancellationToken cancellationToken = default)
        => await context.Projects
            .AsNoTracking()
            .Include(x => x.LegacySlugs)
            .Include(x => x.LegacyCategories)
            .AsSplitQuery()
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<ProjectLegacySlug>> GetAllLegacySlugsAsync(CancellationToken cancellationToken = default)
        => await context.ProjectLegacySlugs.AsNoTracking().ToListAsync(cancellationToken);

    public async Task AddProjectAsync(Project project, CancellationToken cancellationToken = default)
        => await context.Projects.AddAsync(project, cancellationToken);
}
