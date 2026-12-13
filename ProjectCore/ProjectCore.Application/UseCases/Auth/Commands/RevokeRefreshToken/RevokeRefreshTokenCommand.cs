using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Auth.Commands.RevokeRefreshToken;

/// <summary>Logout: revokes the given refresh token if it belongs to the user. Unknown tokens are ignored.</summary>
public sealed class RevokeRefreshTokenCommand : ICommand
{
    public string RefreshToken { get; init; } = default!;
    public Guid UserId { get; init; }
}
