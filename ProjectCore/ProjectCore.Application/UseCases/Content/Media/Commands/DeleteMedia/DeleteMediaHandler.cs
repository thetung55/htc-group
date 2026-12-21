using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Media.Commands.DeleteMedia;

public sealed class DeleteMediaHandler(
    IMediaRepository mediaRepository,
    IFileStorage fileStorage,
    IUnitOfWork unitOfWork,
    ILogger<DeleteMediaHandler> logger) : ICommandHandler<DeleteMediaCommand>
{
    public async Task<Unit> Handle(DeleteMediaCommand command, CancellationToken cancellationToken)
    {
        var media = await mediaRepository.GetByIdAsync(command.Id, cancellationToken)
                    ?? throw new ContentNotFoundException(ErrorCodes.Media.NotFound);

        if (await mediaRepository.IsInUseAsync(media, cancellationToken))
        {
            if (!command.Force) throw new ContentInUseException(ErrorCodes.Media.InUse, media.FileName);
            await mediaRepository.DetachUsagesAsync(media.Id, command.DeletedBy, cancellationToken);
        }

        mediaRepository.Remove(media);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await fileStorage.DeleteAsync(media.StoragePath, cancellationToken);

        logger.LogInformation(LogEvents.MediaDeleted, "Media deleted. MediaId={MediaId} Path={Path} Force={Force} By={UserId}",
            media.Id, media.StoragePath, command.Force, command.DeletedBy);
        return Unit.Value;
    }
}
