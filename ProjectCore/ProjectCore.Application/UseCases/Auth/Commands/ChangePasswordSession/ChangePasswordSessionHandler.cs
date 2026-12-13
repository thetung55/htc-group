using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.UseCases.Auth.Commands.ChangePassword;
using ProjectCore.Application.UseCases.Users.Queries.GetAuthUser;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Application.UseCases.Auth.Commands.ChangePasswordSession;

public sealed class ChangePasswordSessionHandler(
    IMediator mediator,
    AuthSessionIssuer sessionIssuer) : ICommandHandler<ChangePasswordSessionCommand, AuthSessionResult>
{
    public async Task<AuthSessionResult> Handle(ChangePasswordSessionCommand command, CancellationToken cancellationToken)
    {
        await mediator.Send(new ChangePasswordCommand
        {
            UserId = command.UserId,
            CurrentPassword = command.CurrentPassword,
            NewPassword = command.NewPassword,
        }, cancellationToken);

        var user = await mediator.Send(new GetAuthUserQuery { UserId = command.UserId }, cancellationToken)
            ?? throw new UnauthenticatedException();

        return await sessionIssuer.IssueAsync(user, command.ClientIpHash, cancellationToken);
    }
}
