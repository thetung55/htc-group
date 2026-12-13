using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Auth.Commands.Logout;

public sealed class LogoutCommand : ICommand
{
    public Guid UserId { get; init; }
    public string? UserName { get; init; }
    public string? RefreshToken { get; init; }
}
