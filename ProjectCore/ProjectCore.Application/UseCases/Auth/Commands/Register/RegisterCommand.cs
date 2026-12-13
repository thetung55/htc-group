using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.UseCases.Users.Commands.Login;

namespace ProjectCore.Application.UseCases.Auth.Commands.Register;

/// <summary>Self-service sign-up. Returns the new user's identity (the caller issues tokens = signed in).</summary>
public sealed class RegisterCommand : ICommand<LoginUserResult>
{
    public string UserName { get; init; } = default!;
    public string Email { get; init; } = default!;
    /// <summary>Plain-text password, hashed inside the handler.</summary>
    public string Password { get; init; } = default!;
    public string? FullName { get; init; }
}
