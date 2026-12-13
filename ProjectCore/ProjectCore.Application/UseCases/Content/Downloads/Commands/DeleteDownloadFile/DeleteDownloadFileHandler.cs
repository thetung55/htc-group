using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Downloads.Commands.DeleteDownloadFile;

public sealed class DeleteDownloadFileHandler(
    IDownloadFileRepository repository,
    IUnitOfWork unitOfWork,
    ILogger<DeleteDownloadFileHandler> logger) : ICommandHandler<DeleteDownloadFileCommand>
{
    public async Task<Unit> Handle(DeleteDownloadFileCommand command, CancellationToken cancellationToken)
    {
        var file = await repository.GetByIdAsync(command.Id, cancellationToken)
                   ?? throw new ContentNotFoundException(ErrorCodes.Download.NotFound);
        repository.Remove(file);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(LogEvents.ContentDeleted, "Download file deleted. Id={Id} By={UserId}", file.Id, command.DeletedBy);
        return Unit.Value;
    }
}
