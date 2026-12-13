using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Queries.GetPublicProductBySlug;

public sealed class GetPublicProductBySlugQuery : IQuery<ProductDetailDto>
{
    public string Slug { get; init; } = default!;
}
