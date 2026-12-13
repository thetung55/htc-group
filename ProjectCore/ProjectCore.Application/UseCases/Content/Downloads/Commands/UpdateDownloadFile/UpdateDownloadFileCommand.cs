using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.Downloads.Commands.UpdateDownloadFile;

public sealed class UpdateDownloadFileCommand : ICommand
{
    public DownloadFileInput Input { get; init; } = default!;
    public Guid Id { get; init; }
    public Guid UpdatedBy { get; init; }
}
