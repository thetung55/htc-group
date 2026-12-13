using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Downloads.Commands.RegisterDownload;

public sealed class RegisterDownloadHandler(
    IDownloadFileRepository repository,
    IRecentActionGuard recentActionGuard,
    IMediaUrlResolver mediaUrls,
    IUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider,
    ILogger<RegisterDownloadHandler> logger) : ICommandHandler<RegisterDownloadCommand, DownloadLinkDto>
{
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(30);

    public async Task<DownloadLinkDto> Handle(RegisterDownloadCommand command, CancellationToken cancellationToken)
    {
        var file = await repository.GetByIdAsync(command.Id, cancellationToken);
        if (file is null || !file.IsPublished || file.PublishedAt > dateTimeProvider.UtcNow)
            throw new ContentNotFoundException(ErrorCodes.Download.NotFound);
        var url = file.FileUrl(mediaUrls) ?? throw new ContentNotFoundException(ErrorCodes.Download.FileMissing);

        if (recentActionGuard.TryRegister($"download:{file.Id}:{command.ClientKey}", Window))
        {
            file.RegisterDownload();
            await unitOfWork.SaveChangesAsync(cancellationToken);
            logger.LogInformation(LogEvents.DownloadRegistered, "Download counted. Id={Id} Count={Count}", file.Id, file.DownloadCount);
        }
        return new DownloadLinkDto(url, file.DownloadCount);
    }
}
