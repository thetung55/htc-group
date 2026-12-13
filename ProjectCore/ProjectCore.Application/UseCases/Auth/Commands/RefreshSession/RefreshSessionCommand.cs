using MediatR;

namespace ProjectCore.Application.UseCases.Auth.Commands.RefreshSession;

public sealed class RefreshSessionCommand : IRequest<AuthSessionResult>
{
    public string AccessToken { get; init; } = default!;
    public string RefreshToken { get; init; } = default!;
    public string? ClientIpHash { get; init; }
}
