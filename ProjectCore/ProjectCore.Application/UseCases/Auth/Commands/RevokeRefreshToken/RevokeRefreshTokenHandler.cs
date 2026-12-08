using MediatR;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Interfaces.AuthRepository;

namespace ProjectCore.Application.UseCases.Auth.Commands.RevokeRefreshToken;

public sealed class RevokeRefreshTokenHandler(
    IRefreshTokenRepository refreshTokenRepository,
    IUnitOfWork unitOfWork) : IRequestHandler<RevokeRefreshTokenCommand, Unit>
{
    public async Task<Unit> Handle(RevokeRefreshTokenCommand command, CancellationToken cancellationToken)
    {
        var stored = await refreshTokenRepository.GetByHashAsync(SecureToken.Hash(command.RefreshToken), cancellationToken);
        if (stored is not null && stored.UserId == command.UserId && !stored.IsRevoked)
        {
            stored.Revoke(DateTime.UtcNow);
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
        return Unit.Value;
    }
}
