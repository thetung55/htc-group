using MediatR;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Downloads.Queries.GetDownloadFileById;

public sealed class GetDownloadFileByIdHandler(IDownloadFileRepository repository)
    : IRequestHandler<GetDownloadFileByIdQuery, DownloadFileDto>
{
    public async Task<DownloadFileDto> Handle(GetDownloadFileByIdQuery query, CancellationToken cancellationToken)
    {
        var file = await repository.GetByIdAsync(query.Id, cancellationToken)
                   ?? throw new ContentNotFoundException("Download file", query.Id);
        return file.ToDto();
    }
}
