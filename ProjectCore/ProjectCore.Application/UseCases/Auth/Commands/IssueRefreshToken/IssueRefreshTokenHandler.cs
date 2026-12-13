using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Entities.Auth;
using ProjectCore.Domain.Interfaces.AuthRepository;

namespace ProjectCore.Application.UseCases.Auth.Commands.IssueRefreshToken;

public sealed class IssueRefreshTokenHandler(
    IRefreshTokenRepository refreshTokenRepository,
    IUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider) : ICommandHandler<IssueRefreshTokenCommand, string>
{
    public async Task<string> Handle(IssueRefreshTokenCommand command, CancellationToken cancellationToken)
    {
        var raw = SecureToken.Generate(64);
        var token = new RefreshToken(Guid.NewGuid(), command.UserId, SecureToken.Hash(raw),
            dateTimeProvider.UtcNow.Add(command.Lifetime), command.ClientIpHash);

        await refreshTokenRepository.AddAsync(token, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return raw;
    }
}
