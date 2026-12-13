using FluentValidation;
using MediatR;
using ProjectCore.Application.Exceptions;
using ProjectCore.Domain.Errors;

namespace ProjectCore.Application.Abstractions.Behaviors;

/// <summary>
/// Runs all registered FluentValidation validators for a MediatR request before executing its handler.
/// Ensures Application invariants hold regardless of entry point (HTTP API, CLI, background jobs, tests).
/// </summary>
public sealed class ValidationBehavior<TRequest, TResponse>(
    IEnumerable<IValidator<TRequest>> validators)
    : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    public async Task<TResponse> Handle(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken)
    {
        if (!validators.Any())
            return await next();

        var context = new ValidationContext<TRequest>(request);
        var results = await Task.WhenAll(validators.Select(v => v.ValidateAsync(context, cancellationToken)));

        var errors = results
            .SelectMany(r => r.Errors)
            .Where(f => f is not null)
            .Select(f => new ValidationErrorItem(
                ToCamelCasePath(f.PropertyName),
                int.TryParse(f.ErrorCode, out var code) ? code : ErrorCodes.Common.InvalidValue.Code,
                f.ErrorMessage))
            .ToList();

        if (errors.Count > 0)
            throw new RequestValidationException(errors);

        return await next();
    }

    private static string? ToCamelCasePath(string? propertyName)
    {
        if (string.IsNullOrWhiteSpace(propertyName)) return null;
        return string.Join('.', propertyName.Split('.').Select(p =>
            p.Length == 0 ? p : char.ToLowerInvariant(p[0]) + p[1..]));
    }
}
