using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Downloads.Queries.GetDownloadFileById;

public sealed class GetDownloadFileByIdQuery : IQuery<DownloadFileDto>
{
    public Guid Id { get; init; }
}
