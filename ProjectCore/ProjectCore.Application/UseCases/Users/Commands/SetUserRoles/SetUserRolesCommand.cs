using MediatR;

namespace ProjectCore.Application.UseCases.Users.Commands.SetUserRoles;

/// <summary>Replace the roles of a user (e.g. make an account "Người đăng tin" = EDITOR).</summary>
public sealed class SetUserRolesCommand : IRequest<Unit>
{
    public Guid UserId { get; init; }
    public IReadOnlyList<Guid> RoleIds { get; init; } = [];
    public Guid UpdatedBy { get; init; }
}
