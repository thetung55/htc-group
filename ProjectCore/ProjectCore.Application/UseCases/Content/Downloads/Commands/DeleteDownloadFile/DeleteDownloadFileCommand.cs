using MediatR;

namespace ProjectCore.Application.UseCases.Content.Downloads.Commands.DeleteDownloadFile;

public sealed class DeleteDownloadFileCommand : IRequest<Unit>
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}
