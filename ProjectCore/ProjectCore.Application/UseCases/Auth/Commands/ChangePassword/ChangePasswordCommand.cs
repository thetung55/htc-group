using MediatR;

namespace ProjectCore.Application.UseCases.Auth.Commands.ChangePassword;

/// <summary>Signed-in user changes their password. Every refresh token of the user is revoked.</summary>
public sealed class ChangePasswordCommand : IRequest<Unit>
{
    public Guid UserId { get; init; }
    public string CurrentPassword { get; init; } = default!;
    public string NewPassword { get; init; } = default!;
}
