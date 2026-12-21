using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Application.Common.Models;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.FacebookPosts.Queries.GetFacebookPostImports;

public sealed class GetFacebookPostImportsHandler(IFacebookPostImportRepository repository)
    : IQueryHandler<GetFacebookPostImportsQuery, PagedResult<FacebookPostImportDto>>
{
    public async Task<PagedResult<FacebookPostImportDto>> Handle(GetFacebookPostImportsQuery query, CancellationToken cancellationToken)
    {
        var (data, total) = await repository.GetDataAsync(new FacebookPostImportSearch
        {
            ImportStatus = query.ImportStatus,
            OnlyErrors = query.OnlyErrors,
            Keyword = query.Keyword,
            PostTitle = query.PostTitle,
            ReceivedFrom = query.ReceivedFrom,
            ReceivedTo = query.ReceivedTo,
            NextAttemptFrom = query.NextAttemptFrom,
            NextAttemptTo = query.NextAttemptTo,
            SortBy = query.SortBy,
            SortDescending = query.SortDescending,
            Page = query.Page,
            PageSize = query.PageSize,
        }, cancellationToken);
        return new PagedResult<FacebookPostImportDto>(data.Select(x => x.ToDto()).ToList(), total, query.Page, query.PageSize);
    }
}
