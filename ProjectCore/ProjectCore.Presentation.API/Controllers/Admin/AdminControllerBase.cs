using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ProjectCore.Presentation.API.Controllers.Admin;

/// <summary>
/// Base for content-management controllers under /api/admin. Every public action needs the permission
/// "{Controller}.{Action}" (checked by PermissionAuthorizationFilter, created by ApiPermissionScanner).
/// </summary>
[ApiController]
[Authorize]
public abstract class AdminControllerBase(IMediator mediator) : ControllerBase
{
    protected IMediator Mediator { get; } = mediator;

    protected Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
