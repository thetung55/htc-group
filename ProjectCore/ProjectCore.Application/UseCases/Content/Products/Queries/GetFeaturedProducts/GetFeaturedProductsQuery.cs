using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Queries.GetFeaturedProducts;

/// <summary>Home-page product block: published products marked "Hiá»ƒn thá»‹ trÃªn trang chá»§" (BR-024/036), newest first.</summary>
public sealed class GetFeaturedProductsQuery : IQuery<IReadOnlyList<ProductListItemDto>>
{
    public int Limit { get; init; } = 24;
}
