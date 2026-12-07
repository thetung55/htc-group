using ProjectCore.Domain.Errors;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Commands.DeleteBanner;

public sealed class DeleteBannerHandler(IBannerRepository repository, IUnitOfWork unitOfWork, ILogger<DeleteBannerHandler> logger)
    : IRequestHandler<DeleteBannerCommand, Unit>
{
    public async Task<Unit> Handle(DeleteBannerCommand command, CancellationToken cancellationToken)
    {
        var banner = await repository.GetByIdAsync(command.Id, cancellationToken) ?? throw new ContentNotFoundException(ErrorCodes.Banner.NotFound);
        repository.Remove(banner);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(LogEvents.ContentDeleted, "Banner deleted. Id={Id} By={UserId}", banner.Id, command.DeletedBy);
        return Unit.Value;
    }
}
