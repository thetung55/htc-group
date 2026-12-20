using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Commands.SaveVideo;

public sealed class SaveVideoHandler(
    IVideoRepository videoRepository,
    IMediaRepository mediaRepository,
    IUnitOfWork unitOfWork,
    ILogger<SaveVideoHandler> logger) : ICommandHandler<SaveVideoCommand, Guid>
{
    public async Task<Guid> Handle(SaveVideoCommand command, CancellationToken cancellationToken)
    {
        if (command.VideoMediaId is { } mediaId)
        {
            var videoMedia = await mediaRepository.GetByIdAsync(mediaId, cancellationToken)
                             ?? throw new ContentNotFoundException(ErrorCodes.Media.NotFound);
            if (!videoMedia.MimeType.StartsWith("video/", StringComparison.OrdinalIgnoreCase))
                throw new InvalidMediaException(ErrorCodes.Media.NotVideo, videoMedia.FileName);
        }
        await mediaRepository.EnsureMediaExistAsync([command.ThumbnailMediaId], cancellationToken, imagesOnly: true);

        Video video;
        if (command.Id is { } id)
        {
            video = await videoRepository.GetByIdAsync(id, cancellationToken) ?? throw new ContentNotFoundException(ErrorCodes.Video.NotFound);
        }
        else
        {
            video = new Video(Guid.NewGuid(), command.Title, command.VideoMediaId, command.SortOrder, command.UserId, command.ExternalUrl);
            await videoRepository.AddAsync(video, cancellationToken);
        }

        video.Update(command.Title, command.VideoMediaId, command.ThumbnailMediaId, command.SortOrder, command.IsActive, command.UserId, command.TitleEn, command.ExternalUrl);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(command.Id is null ? LogEvents.ContentCreated : LogEvents.ContentUpdated,
            "Video saved. Id={Id} By={UserId}", video.Id, command.UserId);
        return video.Id;
    }
}
