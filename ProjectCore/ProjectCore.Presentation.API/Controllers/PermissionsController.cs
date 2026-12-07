using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.UseCases.Permissions.Queries.GetPermissions;
using ProjectCore.Application.UseCases.Permissions.Scan;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PermissionsController : ControllerBase
{
    private readonly IMediator _mediator;

    public PermissionsController(IMediator mediator) => _mediator = mediator;

    /// <summary>All permissions grouped by module with Vietnamese names and suggested dependencies.</summary>
    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken)
    {
        var modules = await _mediator.Send(new GetPermissionsQuery(), cancellationToken);
        return Ok(ApiResponse<object>.Ok(modules));
    }

    /// <summary>Scan all API controllers and synchronise discovered permissions to the database.</summary>
    [HttpPost("scan")]
    public async Task<IActionResult> Scan(CancellationToken cancellationToken)
    {
        var userId = Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
            ? id
            : Guid.Empty;

        await _mediator.Send(new SyncPermissionsCommand { IssuedByUserId = userId }, cancellationToken);

        return Ok(ApiResponse.Ok(SuccessMessages.Permission.Synced));
    }
}
