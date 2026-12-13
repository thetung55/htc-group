using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Auth.Commands.RegisterSession;

public sealed class RegisterSessionCommand : ICommand<AuthSessionResult>
{
    public string UserName { get; init; } = default!;
    public string Email { get; init; } = default!;
    public string Password { get; init; } = default!;
    public string? FullName { get; init; }
    public string? ClientIpHash { get; init; }
}
