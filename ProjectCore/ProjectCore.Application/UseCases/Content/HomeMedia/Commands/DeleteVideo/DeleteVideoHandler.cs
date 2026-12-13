using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Commands.DeleteVideo;

public sealed class DeleteVideoHandler(IVideoRepository repository, IUnitOfWork unitOfWork, ILogger<DeleteVideoHandler> logger)
    : ICommandHandler<DeleteVideoCommand>
{
    public async Task<Unit> Handle(DeleteVideoCommand command, CancellationToken cancellationToken)
    {
        var video = await repository.GetByIdAsync(command.Id, cancellationToken) ?? throw new ContentNotFoundException(ErrorCodes.Video.NotFound);
        repository.Remove(video);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(LogEvents.ContentDeleted, "Video deleted. Id={Id} By={UserId}", video.Id, command.DeletedBy);
        return Unit.Value;
    }
}
