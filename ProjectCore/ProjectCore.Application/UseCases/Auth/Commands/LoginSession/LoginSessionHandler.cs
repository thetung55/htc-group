using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.UseCases.Users.Commands.Login;

namespace ProjectCore.Application.UseCases.Auth.Commands.LoginSession;

public sealed class LoginSessionHandler(
    IMediator mediator,
    AuthSessionIssuer sessionIssuer) : ICommandHandler<LoginSessionCommand, AuthSessionResult>
{
    public async Task<AuthSessionResult> Handle(LoginSessionCommand command, CancellationToken cancellationToken)
    {
        var user = await mediator.Send(new LoginUserCommand
        {
            UserNameOrEmail = command.UserNameOrEmail,
            Password = command.Password,
        }, cancellationToken);

        return await sessionIssuer.IssueAsync(user, command.ClientIpHash, cancellationToken);
    }
}
