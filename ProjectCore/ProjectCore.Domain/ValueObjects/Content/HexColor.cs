using System.Text.RegularExpressions;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.ValueObjects.Content;

/// <summary>6-digit CSS hex color normalized to lowercase (e.g. "#0098c7").</summary>
public sealed partial record HexColor : ISingleValueObject
{
    public const int MaxLength = 16;

    [GeneratedRegex("^#[0-9A-Fa-f]{6}$")]
    private static partial Regex Pattern();

    public string Value { get; }

    public HexColor(string value)
    {
        var trimmed = (value ?? string.Empty).Trim();
        if (!Pattern().IsMatch(trimmed))
            throw new DomainValidationException(ErrorCodes.HomeContent.InvalidColorHex, trimmed);

        Value = trimmed.ToLowerInvariant();
    }

    object ISingleValueObject.GetRawValue() => Value;

    public override string ToString() => Value;
}
