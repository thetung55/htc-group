using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;
using MediaEntity = ProjectCore.Domain.Entities.Content.Media;

namespace ProjectCore.Application.UseCases.Content.Media.Commands.UploadMedia;

public sealed class UploadMediaHandler(
    IMediaRepository mediaRepository,
    IFileStorage fileStorage,
    IMediaUrlResolver mediaUrls,
    IMediaUploadConfig uploadConfig,
    IUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider,
    ILogger<UploadMediaHandler> logger) : ICommandHandler<UploadMediaCommand, MediaDto>
{
    public async Task<MediaDto> Handle(UploadMediaCommand command, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(command.Content);
        var mimeType = MediaRules.GetMimeType(command.FileName);
        if (mimeType is null)
            Reject(command, ErrorCodes.Media.TypeNotAllowed, string.Join(", ", MediaRules.Extensions));
        if (command.Length <= 0)
            Reject(command, ErrorCodes.Media.Empty);
        if (command.Length > uploadConfig.MaxFileSizeBytes)
            Reject(command, ErrorCodes.Media.TooLarge, uploadConfig.MaxFileSizeBytes / 1024 / 1024);
        if (!await FileSignature.MatchesAsync(command.Content, mimeType!, cancellationToken))
            Reject(command, ErrorCodes.Media.ContentMismatch);

        var now = dateTimeProvider.UtcNow;
        var relativePath = $"{now:yyyy}/{now:MM}/{MediaRules.SanitizeFileName(command.FileName)}";
        var storedPath = await fileStorage.SaveAsync(command.Content, relativePath, cancellationToken);

        try
        {
            var media = new MediaEntity(Guid.NewGuid(), Path.GetFileName(command.FileName), storedPath, mimeType!, command.Length, command.CreatedBy);
            if (!string.IsNullOrWhiteSpace(command.AltText)) media.UpdateAltText(command.AltText, command.CreatedBy);
            await mediaRepository.AddAsync(media, cancellationToken);
            await unitOfWork.SaveChangesAsync(cancellationToken);

            logger.LogInformation(LogEvents.MediaUploaded,
                "Media uploaded. MediaId={MediaId} Path={Path} Size={Size} By={UserId}",
                media.Id, storedPath, command.Length, command.CreatedBy);
            return media.ToDto(mediaUrls);
        }
        catch
        {
            await fileStorage.DeleteAsync(storedPath, CancellationToken.None);
            throw;
        }
    }

    private void Reject(UploadMediaCommand command, ErrorDefinition error, params object?[] args)
    {
        logger.LogWarning(LogEvents.MediaRejected, "Upload rejected. FileName={FileName} ErrorCode={ErrorCode} By={UserId}",
            command.FileName, error.Code, command.CreatedBy);
        throw new InvalidMediaException(error, args);
    }
}
