using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Categories.Queries.GetCategoryById;

public sealed class GetCategoryByIdHandler(CategoryRepositories repositories, IMediaUrlResolver mediaUrls) : IQueryHandler<GetCategoryByIdQuery, CategoryDto>
{
    public Task<CategoryDto> Handle(GetCategoryByIdQuery query, CancellationToken cancellationToken)
        => query.Kind switch
        {
            CategoryKind.Product => GetAsync(repositories.Products, query, cancellationToken),
            CategoryKind.Post => GetAsync(repositories.Posts, query, cancellationToken),
            CategoryKind.Download => GetAsync(repositories.Downloads, query, cancellationToken),
            _ => throw new ArgumentOutOfRangeException(nameof(query.Kind)),
        };

    private async Task<CategoryDto> GetAsync<T>(ICategoryRepository<T> repository, GetCategoryByIdQuery query,
        CancellationToken cancellationToken) where T : CategoryBase
    {
        var category = await repository.GetByIdAsync(query.Id, cancellationToken)
                       ?? throw new ContentNotFoundException(ErrorCodes.Category.NotFound, CategoryRepositories.EntityName(query.Kind));
        return category.ToDto(await repository.CountItemsAsync(category.Id, cancellationToken), mediaUrls);
    }
}
