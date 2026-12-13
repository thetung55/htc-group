using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.UseCases.Auth.Commands.Register;

namespace ProjectCore.Application.UseCases.Auth.Commands.RegisterSession;

public sealed class RegisterSessionHandler(
    IMediator mediator,
    AuthSessionIssuer sessionIssuer) : ICommandHandler<RegisterSessionCommand, AuthSessionResult>
{
    public async Task<AuthSessionResult> Handle(RegisterSessionCommand command, CancellationToken cancellationToken)
    {
        var user = await mediator.Send(new RegisterCommand
        {
            UserName = command.UserName,
            Email = command.Email,
            Password = command.Password,
            FullName = command.FullName,
        }, cancellationToken);

        return await sessionIssuer.IssueAsync(user, command.ClientIpHash, cancellationToken);
    }
}
