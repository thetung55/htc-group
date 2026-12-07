using System.Reflection;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Mvc.Filters;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.ValueObjects.Permission;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Permissions;

/// <summary>
/// Marks a controller or action that needs authentication only (no permission), e.g. /api/auth/me.
/// Such actions are also left out of the permission scan.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class SkipPermissionCheckAttribute : Attribute;

/// <summary>
/// Global filter: an action that requires authorization also requires the JWT claim
/// <c>permission = CONTROLLER.ACTION</c> (same code as <see cref="ApiPermissionScanner"/> generates).
/// Anonymous endpoints ([AllowAnonymous] or no [Authorize]) and [SkipPermissionCheck] are not checked.
/// </summary>
public sealed class PermissionAuthorizationFilter(ILogger<PermissionAuthorizationFilter> logger) : IAuthorizationFilter
{
    public const string PermissionClaimType = "permission";

    public void OnAuthorization(AuthorizationFilterContext context)
    {
        if (context.ActionDescriptor is not ControllerActionDescriptor action) return;
        if (!RequiresPermission(action.ControllerTypeInfo, action.MethodInfo)) return;

        var user = context.HttpContext.User;
        if (user.Identity?.IsAuthenticated != true)
        {
            context.Result = new UnauthorizedObjectResult(ApiResponse.Fail(ErrorCodes.Auth.Unauthenticated));
            return;
        }

        var required = PermissionCodeFor(action.ControllerTypeInfo, action.MethodInfo);
        var granted = user.FindAll(PermissionClaimType)
            .Any(c => string.Equals(c.Value, required, StringComparison.OrdinalIgnoreCase));
        if (granted) return;

        logger.LogWarning(LogEvents.AuthViolation, "Permission denied. Required={Permission} Path={Path}",
            required, context.HttpContext.Request.Path);
        context.Result = new ObjectResult(ApiResponse.FailWith(ErrorCodes.Auth.PermissionDenied, required))
        {
            StatusCode = StatusCodes.Status403Forbidden,
        };
    }

    /// <summary>Module = controller class name without "Controller"; action = method name.</summary>
    public static string PermissionCodeFor(Type controller, MethodInfo method)
        => new PermissionCode(ModuleName(controller), method.Name).Value;

    public static string ModuleName(Type controller)
        => controller.Name.EndsWith("Controller", StringComparison.Ordinal) ? controller.Name[..^"Controller".Length] : controller.Name;

    /// <summary>True when the action needs authorization and is not exempt from the permission check.</summary>
    public static bool RequiresPermission(Type controller, MethodInfo method)
    {
        if (method.IsDefined(typeof(AllowAnonymousAttribute), true) || controller.IsDefined(typeof(AllowAnonymousAttribute), true))
            return false;
        if (method.IsDefined(typeof(SkipPermissionCheckAttribute), true) || controller.IsDefined(typeof(SkipPermissionCheckAttribute), true))
            return false;
        return method.IsDefined(typeof(AuthorizeAttribute), true) || controller.IsDefined(typeof(AuthorizeAttribute), true);
    }
}
