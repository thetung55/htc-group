using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;
using ProjectCore.Domain.Errors;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Validation;

/// <summary>
/// Model-validation messages in Vietnamese with error codes.
/// A message is stored in ModelState as <c>"{code}|{text}"</c> and split again by <see cref="ToResponse"/>.
/// Field names come from <c>[Display(Name = "...")]</c> on request models.
/// </summary>
public static class ValidationMessages
{
    private const char Separator = '|';

    public static string Encode(ErrorDefinition error, string? template = null) => $"{error.Code}{Separator}{template ?? error.Message}";

    /// <summary>Wires the Vietnamese messages into MVC (attribute messages + model-binding messages).</summary>
    public static void Configure(MvcOptions options)
    {
        options.ModelMetadataDetailsProviders.Add(new VietnameseValidationMetadataProvider());

        var m = options.ModelBindingMessageProvider;
        m.SetValueMustNotBeNullAccessor(field => Encode(ErrorCodes.Common.Required, ErrorCodes.Common.Required.Format(field)));
        m.SetMissingBindRequiredValueAccessor(field => Encode(ErrorCodes.Common.Required, ErrorCodes.Common.Required.Format(field)));
        m.SetMissingKeyOrValueAccessor(() => Encode(ErrorCodes.Common.MalformedRequest));
        m.SetMissingRequestBodyRequiredValueAccessor(() => Encode(ErrorCodes.Common.MalformedRequest));
        m.SetAttemptedValueIsInvalidAccessor((_, field) => Encode(ErrorCodes.Common.InvalidValue, ErrorCodes.Common.InvalidValue.Format(field)));
        m.SetUnknownValueIsInvalidAccessor(field => Encode(ErrorCodes.Common.InvalidValue, ErrorCodes.Common.InvalidValue.Format(field)));
        m.SetValueIsInvalidAccessor(_ => Encode(ErrorCodes.Common.InvalidValue, ErrorCodes.Common.InvalidValue.Format("trường")));
        m.SetValueMustBeANumberAccessor(field => Encode(ErrorCodes.Common.InvalidValue, ErrorCodes.Common.InvalidValue.Format(field)));
        m.SetNonPropertyAttemptedValueIsInvalidAccessor(_ => Encode(ErrorCodes.Common.MalformedRequest));
        m.SetNonPropertyUnknownValueIsInvalidAccessor(() => Encode(ErrorCodes.Common.MalformedRequest));
        m.SetNonPropertyValueMustBeANumberAccessor(() => Encode(ErrorCodes.Common.MalformedRequest));
    }

    /// <summary>
    /// Builds the 400 response from ModelState. A body that is not valid JSON (or a value of the wrong type)
    /// gives a single <see cref="ErrorCodes.Common.MalformedRequest"/> error.
    /// </summary>
    public static ApiResponse ToResponse(ModelStateDictionary modelState)
    {
        var entries = modelState.Where(e => e.Value?.Errors.Count > 0).ToList();

        var malformed = entries.FirstOrDefault(e => e.Key.StartsWith('$') || e.Value!.Errors.Any(x => x.Exception is not null));
        if (malformed.Value is not null)
        {
            var field = FieldName(malformed.Key);
            return ApiResponse.Fail(ErrorCodes.Common.MalformedRequest, errors:
                [new ApiError(field, ErrorCodes.Common.MalformedRequest.Code, ErrorCodes.Common.MalformedRequest.Message)]);
        }

        var errors = entries
            .SelectMany(e => e.Value!.Errors.Select(x => Decode(FieldName(e.Key), x.ErrorMessage)))
            .ToList();
        var first = errors.FirstOrDefault();
        // Top-level message: the first field error when there is only one, otherwise the generic one.
        return ApiResponse.Fail(ErrorCodes.Common.ValidationFailed,
            errors.Count == 1 ? first!.Message : null, errors);
    }

    private static ApiError Decode(string? field, string message)
    {
        var i = message.IndexOf(Separator);
        if (i > 0 && int.TryParse(message.AsSpan(0, i), out var code))
            return new ApiError(field, code, message[(i + 1)..]);
        // Attribute without a Vietnamese mapping (should not happen: see VietnameseValidationMetadataProvider).
        return new ApiError(field, ErrorCodes.Common.InvalidValue.Code, message);
    }

    /// <summary>"Input.CategoryIds[0]" / "$.title" → "input.categoryIds[0]" / "title"; empty → null.</summary>
    private static string? FieldName(string key)
    {
        if (key.StartsWith("$.", StringComparison.Ordinal)) key = key[2..];
        else if (key == "$") key = string.Empty;
        if (key.Length == 0) return null;
        return string.Join('.', key.Split('.').Select(p => p.Length == 0 ? p : char.ToLowerInvariant(p[0]) + p[1..]));
    }
}

/// <summary>
/// Gives every validation attribute (also the implicit [Required] of non-nullable references) a Vietnamese
/// message template prefixed with its error code. Overrides messages written on the attributes so that all
/// responses are consistent.
/// </summary>
public sealed class VietnameseValidationMetadataProvider : IValidationMetadataProvider
{
    public void CreateValidationMetadata(ValidationMetadataProviderContext context)
    {
        var isCollection = context.Key.ModelType != typeof(string)
            && typeof(System.Collections.IEnumerable).IsAssignableFrom(context.Key.ModelType);

        foreach (var attribute in context.ValidationMetadata.ValidatorMetadata.OfType<ValidationAttribute>())
        {
            var message = MessageFor(attribute, isCollection);
            if (message is null) continue;
            attribute.ErrorMessageResourceName = null;
            attribute.ErrorMessageResourceType = null;
            attribute.ErrorMessage = message;
        }
    }

    // Template placeholders follow each attribute's FormatErrorMessage: {0} is always the display name.
    private static string? MessageFor(ValidationAttribute attribute, bool isCollection) => attribute switch
    {
        RequiredAttribute => ValidationMessages.Encode(ErrorCodes.Common.Required),
        // StringLength: {1} = max, {2} = min
        PasswordLengthAttribute => ValidationMessages.Encode(ErrorCodes.Common.LengthBetween,
            "{0} phải có ít nhất {2} ký tự và tối đa {1} byte UTF-8."),
        StringLengthAttribute { MinimumLength: > 0 } => ValidationMessages.Encode(ErrorCodes.Common.LengthBetween,
            "{0} phải từ {2} đến {1} ký tự."),
        StringLengthAttribute => ValidationMessages.Encode(ErrorCodes.Common.MaxLength),
        MinLengthAttribute when isCollection => ValidationMessages.Encode(ErrorCodes.Common.MinItems),
        MinLengthAttribute => ValidationMessages.Encode(ErrorCodes.Common.MinLength),
        MaxLengthAttribute => ValidationMessages.Encode(ErrorCodes.Common.MaxLength),
        EmailAddressAttribute => ValidationMessages.Encode(ErrorCodes.Common.InvalidEmail),
        UrlAttribute => ValidationMessages.Encode(ErrorCodes.Common.InvalidUrl),
        RangeAttribute r when IsOpenEnded(r.Maximum) => ValidationMessages.Encode(ErrorCodes.Common.MinValue),
        RangeAttribute => ValidationMessages.Encode(ErrorCodes.Common.OutOfRange),
        RegularExpressionAttribute => ValidationMessages.Encode(ErrorCodes.Common.InvalidFormat),
        _ => ValidationMessages.Encode(ErrorCodes.Common.InvalidValue),
    };

    private static bool IsOpenEnded(object? maximum)
        => maximum is int i && i == int.MaxValue || maximum is long l && l == long.MaxValue || maximum is double d && d == double.MaxValue;
}
