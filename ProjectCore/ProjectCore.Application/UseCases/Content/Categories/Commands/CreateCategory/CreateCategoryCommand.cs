using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;

namespace ProjectCore.Application.UseCases.Content.Categories.Commands.CreateCategory;

public sealed class CreateCategoryCommand : ICommand<Guid>
{
    public CategoryKind Kind { get; init; }
    public string Name { get; init; } = default!;
    public string? NameEn { get; init; }
    /// <summary>Optional; built from the name when empty.</summary>
    public string? Slug { get; init; }
    public string? Description { get; init; }
    public string? DescriptionEn { get; init; }
    public Guid? ParentId { get; init; }
    public int SortOrder { get; init; }
    /// <summary>Product categories only (shown on the home page and product menu).</summary>
    public Guid? ImageMediaId { get; init; }
    public Guid CreatedBy { get; init; }
}
