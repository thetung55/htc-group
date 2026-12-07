using ProjectCore.Application.Logging;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Presentation.API.Errors;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Middleware;

/// <summary>
/// Turns exceptions into <see cref="ApiResponse"/> with an error code (<see cref="ErrorCodes"/>).
/// Domain errors carry their own code; anything else is a bug and returns 1099 without internal details.
/// </summary>
public sealed class ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            // client went away: nothing to answer
        }
        catch (Exception ex)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        var (error, message) = exception switch
        {
            DomainException d => (d.Error, d.Message),
            // Body too large, unreadable form, bad multipart… (Kestrel/ASP.NET input errors)
            BadHttpRequestException => (ErrorCodes.Common.MalformedRequest, ErrorCodes.Common.MalformedRequest.Message),
            _ => (ErrorCodes.Common.Internal, ErrorCodes.Common.Internal.Message),
        };
        var status = exception is BadHttpRequestException bad ? bad.StatusCode : ErrorHttp.StatusOf(error);

        if (status >= 500)
            logger.LogError(LogEvents.UnhandledException, exception,
                "Unhandled exception. Path={Path} Method={Method} StatusCode={StatusCode} ErrorCode={ErrorCode}",
                context.Request.Path, context.Request.Method, status, error.Code);
        else if (status is StatusCodes.Status401Unauthorized or StatusCodes.Status403Forbidden)
            logger.LogWarning(LogEvents.AuthViolation,
                "Auth violation. Path={Path} Method={Method} ErrorCode={ErrorCode} Error={Error}",
                context.Request.Path, context.Request.Method, error.Code, message);
        else
            logger.LogWarning(LogEvents.DomainViolation,
                "Domain violation. Path={Path} Method={Method} ExceptionType={ExceptionType} ErrorCode={ErrorCode} Error={Error}",
                context.Request.Path, context.Request.Method, exception.GetType().Name, error.Code, message);

        if (context.Response.HasStarted) return;

        // Preserve CORS headers added before this middleware so browsers can read error JSON on cross-origin requests.
        var preservedHeaders = context.Response.Headers
            .Where(h => h.Key.StartsWith("Access-Control-", StringComparison.OrdinalIgnoreCase)
                     || h.Key.Equals("Vary", StringComparison.OrdinalIgnoreCase))
            .ToList();

        context.Response.Clear();
        foreach (var header in preservedHeaders)
            context.Response.Headers[header.Key] = header.Value;

        context.Response.StatusCode = status;
        // Same serializer settings as the JWT/429 responses (camelCase, Vietnamese written as-is).
        await context.Response.WriteAsJsonAsync(ApiResponse.Fail(error, message));
    }
}
