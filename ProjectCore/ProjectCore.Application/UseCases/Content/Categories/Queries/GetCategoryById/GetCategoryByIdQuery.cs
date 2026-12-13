using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Categories.Queries.GetCategoryById;

public sealed class GetCategoryByIdQuery : IQuery<CategoryDto>
{
    public CategoryKind Kind { get; init; }
    public Guid Id { get; init; }
}
