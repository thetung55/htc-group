using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Queries.GetFeaturedProducts;

/// <summary>Home-page product block: published products marked "Hiển thị trên trang chủ" (BR-024/036), newest first.</summary>
public sealed class GetFeaturedProductsQuery : IRequest<IReadOnlyList<ProductListItemDto>>
{
    public int Limit { get; init; } = 24;
}
