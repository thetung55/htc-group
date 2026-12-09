using ProjectCore.Domain.Enums;
using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.Entities.Content;

/// <summary>Article: project, design project, news or policy page. Served at "/{slug}".</summary>
public class Post : PublishableEntity
{
    public const int TitleMaxLength = 255;

    public string Title { get; private set; } = default!;
    public string? TitleEn { get; private set; }
    public PostType Type { get; private set; }
    public string? Excerpt { get; private set; }
    public string? ExcerptEn { get; private set; }
    public string? ContentHtml { get; private set; }
    public string? ContentHtmlEn { get; private set; }
    public Guid? CoverMediaId { get; private set; }
    public Media? CoverMedia { get; private set; }
    public bool IsSticky { get; private set; }
    /// <summary>Incremented by the system only (Q-028).</summary>
    public long ViewCount { get; private set; }
    public Guid? AuthorId { get; private set; }

    private readonly List<PostCategoryLink> _categories = new();
    public IReadOnlyCollection<PostCategoryLink> Categories => _categories.AsReadOnly();

    protected Post() { }

    public Post(Guid id, string title, Slug slug, PostType type, Guid createdBy, Guid? authorId = null, int? legacyId = null)
        : base(id, slug, createdBy)
    {
        Title = Required(title, "Tiêu đề", TitleMaxLength);
        Type = type;
        AuthorId = authorId;
        LegacyId = legacyId;
    }

    public void UpdateDetails(string title, Slug slug, PostType type, string? excerpt, string? contentHtml, bool isSticky, Guid updatedBy,
        string? titleEn = null, string? excerptEn = null, string? contentHtmlEn = null)
    {
        Title = Required(title, "Tiêu đề", TitleMaxLength);
        TitleEn = LocalizedField.Resolve(titleEn, TitleEn, "Tiêu đề (EN)", TitleMaxLength);
        Slug = slug ?? throw new ArgumentNullException(nameof(slug));
        Type = type;
        Excerpt = Clean(excerpt, "Tóm tắt", 2000);
        ExcerptEn = LocalizedField.Resolve(excerptEn, ExcerptEn, "Tóm tắt (EN)", 2000);
        ContentHtml = string.IsNullOrWhiteSpace(contentHtml) ? null : contentHtml;
        ContentHtmlEn = LocalizedField.ResolveHtml(contentHtmlEn, ContentHtmlEn);
        IsSticky = isSticky;
        MarkUpdated(updatedBy);
    }

    public void SetCover(Guid? mediaId) => CoverMediaId = mediaId;

    public void SetCategories(IEnumerable<Guid> categoryIds)
    {
        var wanted = categoryIds.Distinct().ToList();
        _categories.RemoveAll(c => !wanted.Contains(c.CategoryId));
        foreach (var id in wanted.Where(id => _categories.All(c => c.CategoryId != id)))
            _categories.Add(new PostCategoryLink(Id, id));
    }

    public void IncrementViews() => ViewCount++;
}

public class PostCategoryLink
{
    public Guid PostId { get; private set; }
    public Guid CategoryId { get; private set; }
    public PostCategory? Category { get; private set; }

    protected PostCategoryLink() { }

    internal PostCategoryLink(Guid postId, Guid categoryId)
    {
        PostId = postId;
        CategoryId = categoryId;
    }
}
