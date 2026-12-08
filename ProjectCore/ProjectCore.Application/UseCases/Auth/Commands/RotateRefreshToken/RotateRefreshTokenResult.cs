using ProjectCore.Application.UseCases.Users.Commands.Login;

namespace ProjectCore.Application.UseCases.Auth.Commands.RotateRefreshToken;

public sealed class RotateRefreshTokenResult
{
    public string RefreshToken { get; init; } = default!;
    public LoginUserResult User { get; init; } = default!;
}
