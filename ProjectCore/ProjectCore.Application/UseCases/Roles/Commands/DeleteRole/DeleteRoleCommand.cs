using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Roles.Commands.DeleteRole;

public sealed class DeleteRoleCommand : ICommand
{
    public Guid Id { get; init; }
}
