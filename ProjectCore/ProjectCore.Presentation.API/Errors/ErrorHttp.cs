using ProjectCore.Domain.Errors;

namespace ProjectCore.Presentation.API.Errors;

/// <summary>HTTP status of each <see cref="ErrorKind"/>.</summary>
public static class ErrorHttp
{
    public static int StatusOf(ErrorKind kind) => kind switch
    {
        ErrorKind.Validation => StatusCodes.Status400BadRequest,
        ErrorKind.BusinessRule => StatusCodes.Status400BadRequest,
        ErrorKind.NotFound => StatusCodes.Status404NotFound,
        ErrorKind.Conflict => StatusCodes.Status409Conflict,
        ErrorKind.Unauthorized => StatusCodes.Status401Unauthorized,
        ErrorKind.Forbidden => StatusCodes.Status403Forbidden,
        ErrorKind.TooManyRequests => StatusCodes.Status429TooManyRequests,
        ErrorKind.BadGateway => StatusCodes.Status502BadGateway,
        ErrorKind.ServiceUnavailable => StatusCodes.Status503ServiceUnavailable,
        ErrorKind.GatewayTimeout => StatusCodes.Status504GatewayTimeout,
        _ => StatusCodes.Status500InternalServerError,
    };

    public static int StatusOf(ErrorDefinition error) => StatusOf(error.Kind);
}
