using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Downloads.Queries.GetDownloadFileById;

public sealed class GetDownloadFileByIdHandler(IDownloadFileRepository repository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetDownloadFileByIdQuery, DownloadFileDto>
{
    public async Task<DownloadFileDto> Handle(GetDownloadFileByIdQuery query, CancellationToken cancellationToken)
    {
        var file = await repository.GetByIdAsync(query.Id, cancellationToken)
                   ?? throw new ContentNotFoundException(ErrorCodes.Download.NotFound);
        return file.ToDto(mediaUrls);
    }
}
