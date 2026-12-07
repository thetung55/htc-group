namespace ProjectCore.Application.Dtos.Permissions;

/// <summary>One permission of the matrix. <see cref="DependsOn"/>: codes the admin UI also needs (suggestion).</summary>
public sealed record PermissionItemDto(Guid Id, string Code, string Action, string Name, IReadOnlyList<string> DependsOn);

/// <summary>Permissions of one module (API controller), with Vietnamese names.</summary>
public sealed record PermissionModuleDto(string Module, string Name, string Group, IReadOnlyList<PermissionItemDto> Permissions);
