using ProjectCore.Application.Exceptions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Presentation.API.Errors;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Middleware;

/// <summary>
/// Turns exceptions into <see cref="ApiResponse"/> with an error code (<see cref="ErrorCodes"/>).
/// Domain errors carry their own code; validation errors return 1001 with field details;
/// anything else is a bug and returns 1099 without internal details.
/// </summary>
public sealed class ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> logger)
{
    /// <summary>Key in <see cref="HttpContext.Items"/> of the error code sent to the client.</summary>
    public const string ErrorCodeItem = "ErrorCode";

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
        ErrorDefinition error;
        string message;
        List<ApiError>? fieldErrors = null;
        int status;

        switch (exception)
        {
            case RequestValidationException validation:
                error = ErrorCodes.Common.ValidationFailed;
                message = validation.Message;
                fieldErrors = validation.Errors
                    .Select(e => new ApiError(e.Field, e.Code, e.Message))
                    .ToList();
                status = ErrorHttp.StatusOf(error);
                break;

            case DomainException domain:
                error = domain.Error;
                message = domain.Message;
                status = ErrorHttp.StatusOf(error);
                break;

            // Body too large, unreadable form, bad multipart… (Kestrel/ASP.NET input errors)
            case BadHttpRequestException bad:
                error = ErrorCodes.Common.MalformedRequest;
                message = ErrorCodes.Common.MalformedRequest.Message;
                status = bad.StatusCode;
                break;

            default:
                error = ErrorCodes.Common.Internal;
                message = ErrorCodes.Common.Internal.Message;
                status = ErrorHttp.StatusOf(error);
                break;
        }

        context.Items[ErrorCodeItem] = error.Code;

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
        await context.Response.WriteAsJsonAsync(ApiResponse.Fail(error, message, fieldErrors));
    }
}
