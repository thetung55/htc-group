using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Products.Queries.GetPublicProducts;

/// <summary>Published products, newest first (BR-011), 16 per page (FR-010).</summary>
public sealed class GetPublicProductsQuery : IQuery<PagedResult<ProductListItemDto>>
{
    public string? CategorySlug { get; init; }
    public string? Keyword { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 16;
}
