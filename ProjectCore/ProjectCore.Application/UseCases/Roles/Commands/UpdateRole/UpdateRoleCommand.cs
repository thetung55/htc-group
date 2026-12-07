using MediatR;

namespace ProjectCore.Application.UseCases.Roles.Commands.UpdateRole;

/// <summary>Updates name / description (null = unchanged). Permissions: <c>SetRolePermissionsCommand</c>.</summary>
public sealed class UpdateRoleCommand : IRequest<Unit>
{
    public Guid Id { get; init; }
    public string? Name { get; init; }
    public string? Description { get; init; }
    public Guid UpdatedBy { get; init; }
}
