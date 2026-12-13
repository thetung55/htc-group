using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.UseCases.Users.Commands.Login;

namespace ProjectCore.Application.UseCases.Users.Queries.GetAuthUser;

/// <summary>
/// Current identity and permissions of a user, read from the database (used when refreshing tokens so role /
/// permission changes take effect). Null when the user no longer exists or is inactive.
/// </summary>
public sealed class GetAuthUserQuery : IQuery<LoginUserResult?>
{
    public Guid UserId { get; init; }
}
