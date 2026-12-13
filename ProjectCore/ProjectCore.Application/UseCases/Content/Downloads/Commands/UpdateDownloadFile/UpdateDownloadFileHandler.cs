using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Downloads.Commands.UpdateDownloadFile;

public sealed class UpdateDownloadFileHandler(
    IDownloadFileRepository repository,
    DownloadFileWriter writer,
    IUnitOfWork unitOfWork,
    ILogger<UpdateDownloadFileHandler> logger) : ICommandHandler<UpdateDownloadFileCommand>
{
    public async Task<Unit> Handle(UpdateDownloadFileCommand command, CancellationToken cancellationToken)
    {
        var file = await repository.GetByIdAsync(command.Id, cancellationToken)
                   ?? throw new ContentNotFoundException(ErrorCodes.Download.NotFound);
        await writer.ApplyAsync(file, command.Input, command.UpdatedBy, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(LogEvents.ContentUpdated, "Download file updated. Id={Id} By={UserId}", file.Id, command.UpdatedBy);
        return Unit.Value;
    }
}
