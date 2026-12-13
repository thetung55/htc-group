using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Categories.Queries.GetCategories;

public sealed class GetCategoriesHandler(CategoryRepositories repositories, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetCategoriesQuery, IReadOnlyList<CategoryDto>>
{
    public Task<IReadOnlyList<CategoryDto>> Handle(GetCategoriesQuery query, CancellationToken cancellationToken)
    {
        var isEn = ContentLocale.IsEn(query.Locale);
        return query.Kind switch
        {
            CategoryKind.Product => ListAsync(repositories.Products, isEn, cancellationToken),
            CategoryKind.Post => ListAsync(repositories.Posts, isEn, cancellationToken),
            CategoryKind.Download => ListAsync(repositories.Downloads, isEn, cancellationToken),
            _ => throw new ArgumentOutOfRangeException(nameof(query.Kind)),
        };
    }

    private async Task<IReadOnlyList<CategoryDto>> ListAsync<T>(ICategoryRepository<T> repository, bool isEn,
        CancellationToken cancellationToken) where T : CategoryBase
    {
        var categories = await repository.GetAllAsync(cancellationToken);
        var counts = await repository.CountPublishedItemsAsync(cancellationToken);
        return categories
            .OrderBy(c => c.SortOrder).ThenBy(c => c.Name)
            .Select(c => c.ToDto(counts.TryGetValue(c.Id, out var n) ? n : 0, mediaUrls, isEn))
            .ToList();
    }
}
