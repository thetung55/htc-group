using System.Diagnostics;
using ProjectCore.Domain.Errors;

namespace ProjectCore.Presentation.API.Models.Responses;

/// <summary>One error detail; <see cref="Field"/> is the camelCase request field for validation errors, null otherwise.</summary>
public sealed record ApiError(string? Field, int Code, string Message);

/// <summary>
/// Envelope of every API response.
/// Success: <c>{ success: true, data, message, errorCode: null, errors: [] }</c>.
/// Failure: <c>{ success: false, data: null, message, errorCode, errors: [{ field, code, message }], traceId }</c>
/// — codes are listed in <see cref="ErrorCodes"/> (docs/error-codes.md).
/// </summary>
public class ApiResponse<T>
{
    public bool Success { get; set; }
    public T? Data { get; set; }
    public string Message { get; set; } = string.Empty;
    public int? ErrorCode { get; set; }
    public List<ApiError> Errors { get; set; } = [];

    /// <summary>Set on failures only: finds the logs, trace and audit rows of the request.</summary>
    public string? TraceId { get; set; }

    protected static string? CurrentTraceId => Activity.Current?.TraceId.ToString();

    public static ApiResponse<T> Ok(T data, string message = SuccessMessages.Default)
        => new() { Success = true, Data = data, Message = message };

    /// <summary>Failure with the catalog message, or a pre-formatted <paramref name="message"/> for the same code.</summary>
    public static ApiResponse<T> Fail(ErrorDefinition error, string? message = null, List<ApiError>? errors = null)
        => new() { Success = false, ErrorCode = error.Code, Message = message ?? error.Message, Errors = errors ?? [], TraceId = CurrentTraceId };
}

public class ApiResponse : ApiResponse<object>
{
    public static ApiResponse Ok(string message = SuccessMessages.Default)
        => new() { Success = true, Message = message };

    public new static ApiResponse Fail(ErrorDefinition error, string? message = null, List<ApiError>? errors = null)
        => new() { Success = false, ErrorCode = error.Code, Message = message ?? error.Message, Errors = errors ?? [], TraceId = CurrentTraceId };

    /// <summary>Failure filled from the catalog template, e.g. <c>Fail(ErrorCodes.Auth.PermissionDenied, "USERS.CREATE")</c>.</summary>
    public static ApiResponse FailWith(ErrorDefinition error, params object?[] args)
        => Fail(error, error.Format(args));
}
