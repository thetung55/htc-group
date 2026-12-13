using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.UseCases.Users.Commands.Login;
using ProjectCore.Domain.Interfaces.UserRepository;

namespace ProjectCore.Application.UseCases.Users.Queries.GetAuthUser;

public sealed class GetAuthUserHandler(
    IUserRepository userRepository,
    IPermissionQueryRepository permissionQueryRepository) : IQueryHandler<GetAuthUserQuery, LoginUserResult?>
{
    public async Task<LoginUserResult?> Handle(GetAuthUserQuery query, CancellationToken cancellationToken)
    {
        // Users has a global filter: inactive users are not found.
        var user = await userRepository.GetByIdAsync(query.UserId, cancellationToken);
        if (user is null) return null;

        var permissions = await permissionQueryRepository.GetPermissionsByUserIdAsync(user.Id, cancellationToken);
        return new LoginUserResult
        {
            UserId      = user.Id,
            UserName    = user.UserName.ToString(),
            Email       = user.Email.ToString(),
            Permissions = permissions.Select(p => p.ToString()).ToList(),
        };
    }
}
