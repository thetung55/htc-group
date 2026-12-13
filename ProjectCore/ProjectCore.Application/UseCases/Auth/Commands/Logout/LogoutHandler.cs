using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Logging;
using ProjectCore.Application.UseCases.Auth.Commands.RevokeRefreshToken;
using ProjectCore.Domain.Enums;

namespace ProjectCore.Application.UseCases.Auth.Commands.Logout;

public sealed class LogoutHandler(
    IMediator mediator,
    ILogger<LogoutHandler> logger,
    IAuditLogger? auditLogger = null) : ICommandHandler<LogoutCommand>
{
    public async Task<Unit> Handle(LogoutCommand command, CancellationToken cancellationToken)
    {
        if (!string.IsNullOrEmpty(command.RefreshToken))
        {
            await mediator.Send(new RevokeRefreshTokenCommand
            {
                RefreshToken = command.RefreshToken,
                UserId = command.UserId,
            }, cancellationToken);
        }

        logger.LogInformation(LogEvents.AuthLogout, "User logged out. UserId={UserId}", command.UserId);

        if (auditLogger is not null)
        {
            await auditLogger.LogAuthEventAsync(
                AuditAction.Logout,
                command.UserId,
                command.UserName,
                null,
                cancellationToken);
        }

        return Unit.Value;
    }
}
