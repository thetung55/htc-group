using MediatR;

namespace ProjectCore.Application.UseCases.Auth.Commands.ChangePasswordSession;

public sealed class ChangePasswordSessionCommand : IRequest<AuthSessionResult>
{
    public Guid UserId { get; init; }
    public string CurrentPassword { get; init; } = default!;
    public string NewPassword { get; init; } = default!;
    public string? ClientIpHash { get; init; }
}
