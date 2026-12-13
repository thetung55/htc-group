using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Auth.Commands.LoginSession;

public sealed class LoginSessionCommand : ICommand<AuthSessionResult>
{
    public string UserNameOrEmail { get; init; } = default!;
    public string Password { get; init; } = default!;
    public string? ClientIpHash { get; init; }
}
