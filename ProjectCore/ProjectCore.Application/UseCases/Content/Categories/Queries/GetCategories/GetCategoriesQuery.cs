using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Categories.Queries.GetCategories;

/// <summary>All categories of a kind, ordered by SortOrder then name, with the number of published items.</summary>
public sealed class GetCategoriesQuery : IQuery<IReadOnlyList<CategoryDto>>
{
    public CategoryKind Kind { get; init; }
    public string? Locale { get; init; }
}
