using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Commands.SaveVideo;

public sealed class SaveVideoHandler(
    IVideoRepository videoRepository,
    IMediaRepository mediaRepository,
    IUnitOfWork unitOfWork,
    ILogger<SaveVideoHandler> logger) : IRequestHandler<SaveVideoCommand, Guid>
{
    public async Task<Guid> Handle(SaveVideoCommand command, CancellationToken cancellationToken)
    {
        var videoMedia = await mediaRepository.GetByIdAsync(command.VideoMediaId, cancellationToken)
                         ?? throw new ContentNotFoundException("Media", command.VideoMediaId);
        if (!videoMedia.MimeType.StartsWith("video/", StringComparison.OrdinalIgnoreCase))
            throw new InvalidMediaException($"Media '{videoMedia.FileName}' is not a video.");
        await mediaRepository.EnsureMediaExistAsync([command.ThumbnailMediaId], cancellationToken, imagesOnly: true);

        Video video;
        if (command.Id is { } id)
        {
            video = await videoRepository.GetByIdAsync(id, cancellationToken) ?? throw new ContentNotFoundException("Video", id);
        }
        else
        {
            video = new Video(Guid.NewGuid(), command.Title, command.VideoMediaId, command.SortOrder, command.UserId);
            await videoRepository.AddAsync(video, cancellationToken);
        }

        video.Update(command.Title, command.VideoMediaId, command.ThumbnailMediaId, command.SortOrder, command.IsActive, command.UserId);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(command.Id is null ? LogEvents.ContentCreated : LogEvents.ContentUpdated,
            "Video saved. Id={Id} By={UserId}", video.Id, command.UserId);
        return video.Id;
    }
}
