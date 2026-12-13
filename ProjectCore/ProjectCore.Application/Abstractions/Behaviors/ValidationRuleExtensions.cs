using System.Text;
using FluentValidation;
using ProjectCore.Domain.Errors;

namespace ProjectCore.Application.Abstractions.Behaviors;

/// <summary>
/// Shared FluentValidation rule extensions that emit the project's catalog error codes and Vietnamese messages.
/// </summary>
public static class ValidationRuleExtensions
{
    public const int MinPasswordLength = 8;
    public const int MaxPasswordUtf8Bytes = 72;

    public static IRuleBuilderOptions<T, string> RequiredField<T>(
        this IRuleBuilder<T, string> ruleBuilder,
        string displayName)
        => ruleBuilder
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Common.Required.Code.ToString())
            .WithMessage(ErrorCodes.Common.Required.Format(displayName));

    public static IRuleBuilderOptions<T, string> ValidPassword<T>(
        this IRuleBuilder<T, string> ruleBuilder,
        string displayName)
        => ruleBuilder
            .Must(p => !string.IsNullOrEmpty(p)
                       && p.Length >= MinPasswordLength
                       && p.Length <= MaxPasswordUtf8Bytes
                       && Encoding.UTF8.GetByteCount(p) <= MaxPasswordUtf8Bytes)
            .WithErrorCode(ErrorCodes.Common.LengthBetween.Code.ToString())
            .WithMessage($"{displayName} phải có ít nhất {MinPasswordLength} ký tự và tối đa {MaxPasswordUtf8Bytes} byte UTF-8.");
}
