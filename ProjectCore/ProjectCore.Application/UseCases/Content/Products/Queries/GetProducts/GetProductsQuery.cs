using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.UseCases.Content.Products.Queries.GetProducts;

/// <summary>Admin list (drafts included).</summary>
public sealed class GetProductsQuery : IQuery<PagedResult<ProductListItemDto>>
{
    public string? Keyword { get; init; }
    public Guid? CategoryId { get; init; }
    public PublishStatus? PublishStatus { get; init; }
    public bool? ShowOnHome { get; init; }
    public string? SortBy { get; init; }
    public bool SortDescending { get; init; } = true;
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
}
