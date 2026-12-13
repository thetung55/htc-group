using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Auth.Commands.ForgotPassword;

/// <summary>
/// Emails a password-reset link when the address belongs to an active user. Always completes the same way,
/// whether or not the address exists, so the endpoint cannot be used to discover accounts.
/// </summary>
public sealed class ForgotPasswordCommand : ICommand
{
    public string Email { get; init; } = default!;
    public string? ClientIpHash { get; init; }
}
