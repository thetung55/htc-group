using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.Media.Commands.DeleteMedia;

public sealed class DeleteMediaCommand : ICommand
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}
