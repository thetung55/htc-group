using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Interfaces.AuthRepository;

namespace ProjectCore.Application.UseCases.Auth.Commands.RevokeRefreshToken;

public sealed class RevokeRefreshTokenHandler(
    IRefreshTokenRepository refreshTokenRepository,
    IUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider) : ICommandHandler<RevokeRefreshTokenCommand>
{
    public async Task<Unit> Handle(RevokeRefreshTokenCommand command, CancellationToken cancellationToken)
    {
        var stored = await refreshTokenRepository.GetByHashAsync(SecureToken.Hash(command.RefreshToken), cancellationToken);
        if (stored is not null && stored.UserId == command.UserId && !stored.IsRevoked)
        {
            stored.Revoke(dateTimeProvider.UtcNow);
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
        return Unit.Value;
    }
}
