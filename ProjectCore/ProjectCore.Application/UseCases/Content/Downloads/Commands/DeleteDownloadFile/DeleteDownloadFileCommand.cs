using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.Downloads.Commands.DeleteDownloadFile;

public sealed class DeleteDownloadFileCommand : ICommand
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}
