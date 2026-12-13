using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Permissions;

namespace ProjectCore.Application.UseCases.Permissions.Queries.GetPermissions;

/// <summary>All permissions grouped by module, in display order (for the role permission matrix).</summary>
public sealed class GetPermissionsQuery : IQuery<IReadOnlyList<PermissionModuleDto>>;
