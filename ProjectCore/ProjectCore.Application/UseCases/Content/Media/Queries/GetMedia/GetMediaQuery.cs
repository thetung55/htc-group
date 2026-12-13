using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Media.Queries.GetMedia;

public sealed class GetMediaQuery : IQuery<PagedResult<MediaDto>>
{
    public string? Keyword { get; init; }
    public string? MimeTypePrefix { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 30;
}
