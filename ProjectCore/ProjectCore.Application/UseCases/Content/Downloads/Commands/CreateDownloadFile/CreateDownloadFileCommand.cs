using MediatR;

namespace ProjectCore.Application.UseCases.Content.Downloads.Commands.CreateDownloadFile;

public sealed class CreateDownloadFileCommand : IRequest<Guid>
{
    public DownloadFileInput Input { get; init; } = default!;
    public Guid CreatedBy { get; init; }
}
