using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Search.Queries.SearchContent;

public sealed class SearchContentHandler(
    IPostRepository postRepository,
    IProjectRepository projectRepository,
    IMediaUrlResolver mediaUrls)
    : IQueryHandler<SearchContentQuery, PagedResult<SearchResultItemDto>>
{
    public async Task<PagedResult<SearchResultItemDto>> Handle(SearchContentQuery query, CancellationToken cancellationToken)
    {
        var locale = ContentLocale.Normalize(query.Locale);
        var isEn = locale == ContentLocale.En;

        var keyword = query.Keyword?.Trim();
        if (string.IsNullOrEmpty(keyword))
            return new PagedResult<SearchResultItemDto>([], 0, query.Page, query.PageSize);

        var take = query.Page * query.PageSize;
        var (posts, postTotal) = await postRepository.GetDataAsync(new PostSearch
        {
            PublishedOnly = true,
            Keyword = keyword,
            SearchLocale = locale,
            SortBy = "PublishedAt",
            SortDescending = true,
            Page = 1,
            PageSize = take,
        }, cancellationToken);

        var (projects, projectTotal) = await projectRepository.GetDataAsync(new ProjectSearch
        {
            PublishedOnly = true,
            Keyword = keyword,
            SearchLocale = locale,
            SortBy = "PublishedAt",
            SortDescending = true,
            Page = 1,
            PageSize = take,
        }, cancellationToken);

        var items = projects
            .Select(p => new SearchResultItemDto(
                "project",
                ContentLocale.Pick(p.Title, p.TitleEn, isEn),
                p.Slug.Value,
                ContentLocale.PickOptional(p.Excerpt, p.ExcerptEn, isEn),
                ContentMapper.Url(p.CoverMedia, mediaUrls),
                p.PublishedAt))
            .Concat(posts.Select(p => new SearchResultItemDto(
                "post",
                ContentLocale.Pick(p.Title, p.TitleEn, isEn),
                p.Slug.Value,
                ContentLocale.PickOptional(p.Excerpt, p.ExcerptEn, isEn),
                ContentMapper.Url(p.CoverMedia, mediaUrls),
                p.PublishedAt)))
            .OrderByDescending(x => x.PublishedAt)
            .ThenBy(x => x.Type, StringComparer.Ordinal)
            .ThenBy(x => x.Slug, StringComparer.Ordinal)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToList();

        return new PagedResult<SearchResultItemDto>(items, postTotal + projectTotal, query.Page, query.PageSize);
    }
}
