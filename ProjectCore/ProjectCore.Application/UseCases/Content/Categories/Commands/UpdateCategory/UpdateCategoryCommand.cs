using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;

namespace ProjectCore.Application.UseCases.Content.Categories.Commands.UpdateCategory;

public sealed class UpdateCategoryCommand : ICommand
{
    public CategoryKind Kind { get; init; }
    public Guid Id { get; init; }
    public string Name { get; init; } = default!;
    public string? NameEn { get; init; }
    public string? Slug { get; init; }
    public string? Description { get; init; }
    public string? DescriptionEn { get; init; }
    public Guid? ParentId { get; init; }
    public int SortOrder { get; init; }
    public Guid? ImageMediaId { get; init; }
    public Guid UpdatedBy { get; init; }
}
