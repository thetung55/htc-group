using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Auth.Commands.RotateRefreshToken;

/// <summary>
/// Exchanges a valid refresh token for a new one (the old one is revoked) and returns the user's current
/// identity and permissions read from the database. Throws InvalidRefreshTokenException otherwise.
/// </summary>
public sealed class RotateRefreshTokenCommand : ICommand<RotateRefreshTokenResult>
{
    public string RefreshToken { get; init; } = default!;
    /// <summary>User id read from the (expired) access token; the refresh token must belong to the same user.</summary>
    public Guid ExpectedUserId { get; init; }
    public TimeSpan Lifetime { get; init; }
    public string? ClientIpHash { get; init; }
}
