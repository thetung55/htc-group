using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.ValueObjects.Content;

namespace ProjectCore.Domain.Entities.Content;

/// <summary>Project building/venue type used in the public filter (Bar, Karaoke, Pub...).</summary>
public class ProjectType : DomainEntity<Guid>, IAggregateRoot
{
    public const int NameMaxLength = 200;

    public string Name { get; private set; } = default!;
    public string? NameEn { get; private set; }
    public Slug Slug { get; private set; } = default!;
    public int SortOrder { get; private set; }
    public bool IsActive { get; private set; } = true;

    private readonly List<ProjectAreaRange> _areaRanges = new();
    public IReadOnlyCollection<ProjectAreaRange> AreaRanges => _areaRanges.AsReadOnly();

    protected ProjectType() { }

    public ProjectType(Guid id, string name, Slug slug, int sortOrder, bool isActive, Guid createdBy, string? nameEn = null)
        : base(id, createdBy)
    {
        SetName(name);
        NameEn = LocalizedField.Resolve(nameEn, null, "Tên loại dự án (EN)", NameMaxLength);
        Slug = slug ?? throw new ArgumentNullException(nameof(slug));
        SortOrder = sortOrder;
        IsActive = isActive;
    }

    public void Update(string name, Slug slug, int sortOrder, bool isActive, Guid updatedBy, string? nameEn = null)
    {
        SetName(name);
        NameEn = LocalizedField.Resolve(nameEn, NameEn, "Tên loại dự án (EN)", NameMaxLength);
        Slug = slug ?? throw new ArgumentNullException(nameof(slug));
        SortOrder = sortOrder;
        IsActive = isActive;
        MarkUpdated(updatedBy);
    }

    private void SetName(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainValidationException(ErrorCodes.Common.Required, "Tên loại dự án");
        var trimmed = name.Trim();
        if (trimmed.Length > NameMaxLength)
            throw new DomainValidationException(ErrorCodes.Common.MaxLength, "Tên loại dự án", NameMaxLength);
        Name = trimmed;
    }

    /// <summary>Eight built-in project types seeded with deterministic IDs in the schema migration.</summary>
    public static readonly (Guid Id, string Name, string Slug, int SortOrder)[] SeededDefaults =
    [
        (new Guid("a1000001-0000-4000-8000-000000000001"), "Bar", "bar", 10),
        (new Guid("a1000001-0000-4000-8000-000000000002"), "Karaoke", "karaoke", 20),
        (new Guid("a1000001-0000-4000-8000-000000000003"), "Pub", "pub", 30),
        (new Guid("a1000001-0000-4000-8000-000000000004"), "Lounge", "lounge", 40),
        (new Guid("a1000001-0000-4000-8000-000000000005"), "Bar Beer", "bar-beer", 50),
        (new Guid("a1000001-0000-4000-8000-000000000006"), "Sky Bar", "sky-bar", 60),
        (new Guid("a1000001-0000-4000-8000-000000000007"), "Beer Garden", "beer-garden", 70),
        (new Guid("a1000001-0000-4000-8000-000000000008"), "Hội trường tiệc cưới", "hoi-truong-tiec-cuoi", 80),
    ];
}

/// <summary>Inclusive area filter range (MinSqm &lt;= AreaSqm &lt;= MaxSqm) belonging to a ProjectType.</summary>
public class ProjectAreaRange : DomainEntity<Guid>, IAggregateRoot
{
    public Guid ProjectTypeId { get; private set; }
    public ProjectType? ProjectType { get; private set; }
    public decimal MinSqm { get; private set; }
    public decimal MaxSqm { get; private set; }
    public AreaRange Range => new(MinSqm, MaxSqm);
    public int SortOrder { get; private set; }
    public bool IsActive { get; private set; } = true;

    /// <summary>Upper bound used for an open-ended range ("over N m²"); the UI shows such a range as "Trên N m²".</summary>
    public const decimal OpenEndedMaxSqm = 100_000m;

    /// <summary>Default bounds seeded for every built-in project type: 200–600, 600–900 and over 900 m².</summary>
    public static readonly (decimal MinSqm, decimal MaxSqm, int SortOrder)[] DefaultBounds =
    [
        (200m, 600m, 10),
        (600m, 900m, 20),
        (900m, OpenEndedMaxSqm, 30),
    ];

    /// <summary>
    /// DefaultBounds for each <see cref="ProjectType.SeededDefaults"/> type, with deterministic IDs
    /// a2000001-0000-4000-8000-{type:D10}{range:D2} (type and range numbered from 1).
    /// </summary>
    public static readonly (Guid Id, Guid ProjectTypeId, decimal MinSqm, decimal MaxSqm, int SortOrder)[] SeededDefaults =
        ProjectType.SeededDefaults
            .SelectMany((type, t) => DefaultBounds.Select((b, r) => (
                new Guid($"a2000001-0000-4000-8000-{t + 1:D10}{r + 1:D2}"),
                type.Id,
                b.MinSqm,
                b.MaxSqm,
                b.SortOrder)))
            .ToArray();

    protected ProjectAreaRange() { }

    public ProjectAreaRange(Guid id, Guid projectTypeId, decimal minSqm, decimal maxSqm, int sortOrder, bool isActive, Guid createdBy)
        : base(id, createdBy)
    {
        var range = new AreaRange(minSqm, maxSqm);
        ProjectTypeId = projectTypeId;
        MinSqm = range.MinSqm;
        MaxSqm = range.MaxSqm;
        SortOrder = sortOrder;
        IsActive = isActive;
    }

    public void Update(Guid projectTypeId, decimal minSqm, decimal maxSqm, int sortOrder, bool isActive, Guid updatedBy)
    {
        var range = new AreaRange(minSqm, maxSqm);
        ProjectTypeId = projectTypeId;
        MinSqm = range.MinSqm;
        MaxSqm = range.MaxSqm;
        SortOrder = sortOrder;
        IsActive = isActive;
        MarkUpdated(updatedBy);
    }
}

/// <summary>Project portfolio item (execution or design). Served at "/du-an/{slug}/".</summary>
public class Project : PublishableEntity
{
    public const int TitleMaxLength = 255;

    public string Title { get; private set; } = default!;
    public string? TitleEn { get; private set; }
    public ProjectKind Kind { get; private set; } = ProjectKind.Project;
    public string? Excerpt { get; private set; }
    public string? ExcerptEn { get; private set; }
    public string? ContentHtml { get; private set; }
    public string? ContentHtmlEn { get; private set; }
    public Guid? CoverMediaId { get; private set; }
    public Media? CoverMedia { get; private set; }
    public Guid? ProjectTypeId { get; private set; }
    public ProjectType? ProjectType { get; private set; }
    public Guid? ProjectAreaRangeId { get; private set; }
    public ProjectAreaRange? ProjectAreaRange { get; private set; }
    public decimal? AreaSqm { get; private set; }
    public bool IsSticky { get; private set; }
    public long ViewCount { get; private set; }
    public Guid? AuthorId { get; private set; }
    /// <summary>Original Posts.Id when migrated from legacy Posts (for idempotency and verification).</summary>
    public Guid? SourcePostId { get; private set; }

    private readonly List<ProjectLegacySlug> _legacySlugs = new();
    public IReadOnlyCollection<ProjectLegacySlug> LegacySlugs => _legacySlugs.AsReadOnly();

    private readonly List<ProjectLegacyCategoryLink> _legacyCategories = new();
    public IReadOnlyCollection<ProjectLegacyCategoryLink> LegacyCategories => _legacyCategories.AsReadOnly();

    protected Project() { }

    public Project(Guid id, string title, Slug slug, ProjectKind kind, Guid createdBy, Guid? authorId = null, int? legacyId = null)
        : base(id, slug, createdBy)
    {
        if (!Enum.IsDefined(kind)) throw new DomainValidationException(ErrorCodes.Project.InvalidKind);
        Title = Required(title, "Tiêu đề dự án", TitleMaxLength);
        Kind = kind;
        AuthorId = authorId;
        LegacyId = legacyId;
    }

    public void UpdateDetails(
        string title,
        Slug slug,
        ProjectKind kind,
        string? excerpt,
        string? contentHtml,
        Guid? projectTypeId,
        decimal? areaSqm,
        bool isSticky,
        Guid updatedBy,
        string? titleEn = null,
        string? excerptEn = null,
        string? contentHtmlEn = null,
        Guid? projectAreaRangeId = null)
    {
        if (!Enum.IsDefined(kind)) throw new DomainValidationException(ErrorCodes.Project.InvalidKind);
        if (areaSqm is <= 0) throw new DomainValidationException(ErrorCodes.Project.InvalidArea);
        Title = Required(title, "Tiêu đề dự án", TitleMaxLength);
        TitleEn = LocalizedField.Resolve(titleEn, TitleEn, "Tiêu đề dự án (EN)", TitleMaxLength);
        Slug = slug ?? throw new ArgumentNullException(nameof(slug));
        Kind = kind;
        Excerpt = Clean(excerpt, "Tóm tắt", 2000);
        ExcerptEn = LocalizedField.Resolve(excerptEn, ExcerptEn, "Tóm tắt (EN)", 2000);
        ContentHtml = string.IsNullOrWhiteSpace(contentHtml) ? null : contentHtml;
        ContentHtmlEn = LocalizedField.ResolveHtml(contentHtmlEn, ContentHtmlEn);
        ProjectTypeId = projectTypeId;
        ProjectAreaRangeId = projectAreaRangeId;
        AreaSqm = areaSqm;
        IsSticky = isSticky;
        MarkUpdated(updatedBy);
    }

    public void SetCover(Guid? mediaId) => CoverMediaId = mediaId;

    public void IncrementViews() => ViewCount++;

    public void AddLegacySlug(Slug slug, Guid? sourcePostId = null)
    {
        ArgumentNullException.ThrowIfNull(slug);
        if (_legacySlugs.All(s => !string.Equals(s.Slug.Value, slug.Value, StringComparison.OrdinalIgnoreCase)))
            _legacySlugs.Add(new ProjectLegacySlug(slug, Id, sourcePostId));
    }

    public void SetLegacyCategories(IEnumerable<Guid> categoryIds)
    {
        var wanted = categoryIds.Distinct().ToList();
        _legacyCategories.RemoveAll(c => !wanted.Contains(c.CategoryId));
        foreach (var id in wanted.Where(id => _legacyCategories.All(c => c.CategoryId != id)))
            _legacyCategories.Add(new ProjectLegacyCategoryLink(Id, id));
    }

    /// <summary>Creates a migrated Project preserving exact source Post ID, audit, publish, SEO, view count and legacy mappings.</summary>
    public static Project FromMigratedPost(Post source)
    {
        ArgumentNullException.ThrowIfNull(source);
        if (!source.Type.IsLegacyProjectType())
            throw new DomainValidationException(ErrorCodes.Project.InvalidKind);

        var kind = source.Type == PostType.Design ? ProjectKind.Design : ProjectKind.Project;
        var project = new Project
        {
            Id = source.Id,
            Title = source.Title,
            TitleEn = source.TitleEn,
            Slug = source.Slug,
            Kind = kind,
            Excerpt = source.Excerpt,
            ExcerptEn = source.ExcerptEn,
            ContentHtml = source.ContentHtml,
            ContentHtmlEn = source.ContentHtmlEn,
            CoverMediaId = source.CoverMediaId,
            IsSticky = source.IsSticky,
            ViewCount = source.ViewCount,
            AuthorId = source.AuthorId,
            SourcePostId = source.Id,
        };
        project.RestoreAuditState(source.CreatedBy, source.CreatedDate, source.UpdatedBy, source.UpdatedDate, source.Status);
        project.RestorePublishingState(
            source.PublishStatus,
            source.PublishedAt,
            source.SeoTitle,
            source.SeoDescription,
            source.LegacyId,
            source.SeoTitleEn,
            source.SeoDescriptionEn);
        project.AddLegacySlug(source.Slug, source.Id);
        project.SetLegacyCategories(source.Categories.Select(c => c.CategoryId));
        return project;
    }
}

/// <summary>Preserves root-level legacy "/{slug}/" -> "/du-an/{project.slug}/" 308 redirect mapping.</summary>
public class ProjectLegacySlug
{
    public Slug Slug { get; private set; } = default!;
    public Guid ProjectId { get; private set; }
    public Project? Project { get; private set; }
    public Guid? SourcePostId { get; private set; }
    public DateTime CreatedDate { get; private set; }

    protected ProjectLegacySlug() { }

    internal ProjectLegacySlug(Slug slug, Guid projectId, Guid? sourcePostId)
    {
        Slug = slug ?? throw new ArgumentNullException(nameof(slug));
        ProjectId = projectId;
        SourcePostId = sourcePostId;
        CreatedDate = DateTime.UtcNow;
    }
}

/// <summary>Preserves legacy PostCategoryLinks for migrated projects.</summary>
public class ProjectLegacyCategoryLink
{
    public Guid ProjectId { get; private set; }
    public Guid CategoryId { get; private set; }
    public PostCategory? Category { get; private set; }

    protected ProjectLegacyCategoryLink() { }

    internal ProjectLegacyCategoryLink(Guid projectId, Guid categoryId)
    {
        ProjectId = projectId;
        CategoryId = categoryId;
    }
}
