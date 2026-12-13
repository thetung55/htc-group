using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Queries.GetRelatedProducts;

/// <summary>"Sáº£n pháº©m khÃ¡c": up to 4 products of the same category, excluding the current one (BR-013).</summary>
public sealed class GetRelatedProductsQuery : IQuery<IReadOnlyList<ProductListItemDto>>
{
    public string Slug { get; init; } = default!;
    public int Limit { get; init; } = 4;
}
