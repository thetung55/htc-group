using ProjectCore.Domain.Errors;

namespace ProjectCore.Application.Exceptions;

public sealed record ValidationErrorItem(string? Field, int Code, string Message);

/// <summary>
/// Thrown by <c>ValidationBehavior</c> when FluentValidation rejects a MediatR request.
/// Mapped by <c>ExceptionMiddleware</c> to the API's standard HTTP 400 validation envelope (errorCode 1001).
/// </summary>
public sealed class RequestValidationException : Exception
{
    public IReadOnlyList<ValidationErrorItem> Errors { get; }

    public RequestValidationException(IReadOnlyList<ValidationErrorItem> errors)
        : base(errors.Count == 1 ? errors[0].Message : ErrorCodes.Common.ValidationFailed.Message)
    {
        Errors = errors;
    }
}
