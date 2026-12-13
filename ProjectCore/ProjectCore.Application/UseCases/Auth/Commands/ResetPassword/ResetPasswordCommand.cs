using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Auth.Commands.ResetPassword;

/// <summary>Sets a new password using the token from the reset email. Every refresh token of the user is revoked.</summary>
public sealed class ResetPasswordCommand : ICommand
{
    public string Token { get; init; } = default!;
    public string NewPassword { get; init; } = default!;
}
