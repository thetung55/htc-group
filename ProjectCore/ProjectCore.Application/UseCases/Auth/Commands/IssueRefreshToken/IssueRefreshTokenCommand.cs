using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Auth.Commands.IssueRefreshToken;

/// <summary>Creates and stores a new refresh token for the user. Returns the raw token (only the hash is stored).</summary>
public sealed class IssueRefreshTokenCommand : ICommand<string>
{
    public Guid UserId { get; init; }
    public TimeSpan Lifetime { get; init; }
    public string? ClientIpHash { get; init; }
}
