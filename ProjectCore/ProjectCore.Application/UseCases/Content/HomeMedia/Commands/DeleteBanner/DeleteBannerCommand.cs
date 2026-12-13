using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.HomeMedia.Commands.DeleteBanner;

public sealed class DeleteBannerCommand : ICommand
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}
