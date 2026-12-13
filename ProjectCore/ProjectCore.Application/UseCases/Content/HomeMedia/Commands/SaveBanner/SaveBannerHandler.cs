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

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Commands.SaveBanner;

public sealed class SaveBannerHandler(
    IBannerRepository bannerRepository,
    IMediaRepository mediaRepository,
    IUnitOfWork unitOfWork,
    ILogger<SaveBannerHandler> logger) : ICommandHandler<SaveBannerCommand, Guid>
{
    public async Task<Guid> Handle(SaveBannerCommand command, CancellationToken cancellationToken)
    {
        await mediaRepository.EnsureMediaExistAsync([command.MediaId], cancellationToken, imagesOnly: true);

        Banner banner;
        if (command.Id is { } id)
        {
            banner = await bannerRepository.GetByIdAsync(id, cancellationToken) ?? throw new ContentNotFoundException(ErrorCodes.Banner.NotFound);
        }
        else
        {
            banner = new Banner(Guid.NewGuid(), command.MediaId, command.SortOrder, command.UserId);
            await bannerRepository.AddAsync(banner, cancellationToken);
        }

        banner.Update(command.MediaId, command.Title, command.LinkUrl, command.SortOrder, command.IsActive, command.UserId, command.TitleEn);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(command.Id is null ? LogEvents.ContentCreated : LogEvents.ContentUpdated,
            "Banner saved. Id={Id} By={UserId}", banner.Id, command.UserId);
        return banner.Id;
    }
}
