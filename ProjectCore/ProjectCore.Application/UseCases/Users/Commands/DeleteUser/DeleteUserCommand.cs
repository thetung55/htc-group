using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Users.Commands.DeleteUser;

public sealed class DeleteUserCommand : ICommand
{
    public Guid Id { get; init; }
}
