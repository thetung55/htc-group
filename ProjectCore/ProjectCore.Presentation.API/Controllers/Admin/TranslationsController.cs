using System.ComponentModel.DataAnnotations;
using MediatR;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.Logging;
using ProjectCore.Application.UseCases.Content.Translations;
using ProjectCore.Domain.Errors;
using ProjectCore.Presentation.API.Models.Responses;
using ProjectCore.Presentation.API.Permissions;

namespace ProjectCore.Presentation.API.Controllers.Admin;

public sealed class PreviewTranslationRequest
{
    [Display(Name = "Nhóm tài nguyên")]
    [Required, StringLength(50)]
    public string Resource { get; set; } = default!;

    [Display(Name = "Mã bản ghi")]
    public Guid? Id { get; set; }

    [Display(Name = "Các trường nguồn")]
    [Required]
    public Dictionary<string, string?> Fields { get; set; } = new();
}

/// <summary>
/// Admin AI quick translation preview. Never writes to the database.
/// Dynamically enforces the exact create (Id == null) or update (Id != null) permission of the target resource.
/// </summary>
[Route("api/admin/translations")]
[SkipPermissionCheck]
public sealed class TranslationsController(
    IMediator mediator,
    ILogger<TranslationsController> logger) : AdminControllerBase(mediator)
{
    [HttpPost("preview")]
    public async Task<IActionResult> Preview([FromBody] PreviewTranslationRequest request, CancellationToken cancellationToken)
    {
        var spec = TranslationResourceCatalog.Resolve(request.Resource);
        var requiredPermission = TranslationResourceCatalog.RequiredPermission(spec, request.Id);

        var hasPermission = User.FindAll(PermissionAuthorizationFilter.PermissionClaimType)
            .Any(c => string.Equals(c.Value, requiredPermission, StringComparison.OrdinalIgnoreCase));
        if (!hasPermission)
        {
            logger.LogWarning(LogEvents.AuthViolation, "Permission denied. Required={Permission} Path={Path}",
                requiredPermission, HttpContext.Request.Path);
            return StatusCode(
                StatusCodes.Status403Forbidden,
                ApiResponse.FailWith(ErrorCodes.Auth.PermissionDenied, requiredPermission));
        }

        var result = await Mediator.Send(new PreviewTranslationCommand
        {
            Resource = spec.Resource,
            Id = request.Id,
            Fields = request.Fields,
            RequestedBy = CurrentUserId,
        }, cancellationToken);

        return Ok(ApiResponse<object>.Ok(result));
    }
}
