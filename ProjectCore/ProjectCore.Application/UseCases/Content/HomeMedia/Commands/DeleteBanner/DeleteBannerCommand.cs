using MediatR;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Commands.DeleteBanner;

public sealed class DeleteBannerCommand : IRequest<Unit>
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}
