using ProjectCore.Domain.Enums;

using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Application.UseCases.Content.Posts;

/// <summary>Fields of the post editor form (create and update). URL: /{slug}.</summary>
public sealed class PostInput
{
    [Required, StringLength(255)]
    public string Title { get; init; } = default!;
    [StringLength(200)]
    public string? Slug { get; init; }
    public PostType Type { get; init; } = PostType.News;
    public string? Excerpt { get; init; }
    public string? ContentHtml { get; init; }
    public Guid? CoverMediaId { get; init; }
    public IReadOnlyList<Guid> CategoryIds { get; init; } = [];
    public bool IsSticky { get; init; }
    public bool Publish { get; init; }
    public DateTime? PublishedAt { get; init; }
    public string? SeoTitle { get; init; }
    public string? SeoDescription { get; init; }
}
