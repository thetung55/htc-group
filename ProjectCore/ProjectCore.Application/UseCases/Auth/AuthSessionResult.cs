using ProjectCore.Application.UseCases.Users.Commands.Login;

namespace ProjectCore.Application.UseCases.Auth;

/// <summary>Issued JWT access token, refresh token, and authenticated user info.</summary>
public sealed class AuthSessionResult
{
    public string AccessToken { get; init; } = default!;
    public string RefreshToken { get; init; } = default!;
    public LoginUserResult User { get; init; } = default!;
}
