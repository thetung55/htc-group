using Microsoft.AspNetCore.Mvc.Controllers;
using ProjectCore.Application.Interfaces;
using ProjectCore.Presentation.API.Controllers.Admin;
using ProjectCore.Presentation.API.Permissions;

namespace ProjectCore.Presentation.API.Middleware;

/// <summary>
/// Audits admin write requests that leave no data change behind: failed, refused, or without effect on the database.
/// Runs outside <see cref="ExceptionMiddleware"/> so it sees the final status code.
/// Anonymous requests are only logged: recording them would let anyone fill the audit table.
/// </summary>
public sealed class AdminActionAuditMiddleware(
    RequestDelegate next,
    IServiceScopeFactory scopeFactory,
    ILogger<AdminActionAuditMiddleware> logger)
{
    private static readonly TimeSpan SaveTimeout = TimeSpan.FromSeconds(5);

    public async Task InvokeAsync(HttpContext context)
    {
        await next(context);

        if (context.User.Identity?.IsAuthenticated != true || !IsWrite(context.Request.Method)) return;
        if (context.GetEndpoint()?.Metadata.GetMetadata<ControllerActionDescriptor>() is not { } action) return;
        if (!IsAdminAction(action)) return;

        // ExceptionMiddleware answers nothing when the client has gone away.
        var abandoned = context.RequestAborted.IsCancellationRequested && !context.Response.HasStarted;
        var status = abandoned ? StatusCodes.Status499ClientClosedRequest : context.Response.StatusCode;
        var succeeded = status < 400;
        if (succeeded && context.RequestServices.GetRequiredService<IAuditChangeState>().HasRecordedChanges) return;

        try
        {
            using var timeout = new CancellationTokenSource(SaveTimeout);
            // Own DI scope: the request's DbContext may still track half-finished changes.
            using var scope = scopeFactory.CreateScope();
            await scope.ServiceProvider.GetRequiredService<IAuditLogger>().LogAdminActionAsync(
                PermissionAuthorizationFilter.ModuleName(action.ControllerTypeInfo),
                action.ActionName,
                context.Request.RouteValues.TryGetValue("id", out var id) ? id?.ToString() : null,
                succeeded,
                status,
                context.Items.TryGetValue(ExceptionMiddleware.ErrorCodeItem, out var code) ? code as int? : null,
                timeout.Token);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Admin action could not be audited. Path={Path} StatusCode={StatusCode}", context.Request.Path, status);
        }
    }

    private static bool IsWrite(string method)
        => !HttpMethods.IsGet(method) && !HttpMethods.IsHead(method) && !HttpMethods.IsOptions(method);

    private static bool IsAdminAction(ControllerActionDescriptor action)
        => typeof(AdminControllerBase).IsAssignableFrom(action.ControllerTypeInfo)
           || PermissionAuthorizationFilter.RequiresPermission(action.ControllerTypeInfo, action.MethodInfo);
}
