using MediatR;

namespace ProjectCore.Application.UseCases.Auth.Commands.Logout;

public sealed class LogoutCommand : IRequest<Unit>
{
    public Guid UserId { get; init; }
    public string? UserName { get; init; }
    public string? RefreshToken { get; init; }
}
