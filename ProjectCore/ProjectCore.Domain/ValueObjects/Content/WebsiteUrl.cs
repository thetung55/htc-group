using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.ValueObjects.Content;

/// <summary>Absolute HTTP/HTTPS URL (e.g. partner website).</summary>
public sealed record WebsiteUrl : ISingleValueObject
{
    public const int MaxLength = 1000;

    public string Value { get; }

    public WebsiteUrl(string value)
    {
        var trimmed = (value ?? string.Empty).Trim();
        if (trimmed.Length == 0)
            throw new DomainValidationException(ErrorCodes.HomeContent.InvalidPartnerWebsite);
        if (trimmed.Length > MaxLength)
            throw new DomainValidationException(ErrorCodes.Common.MaxLength, "Liên kết website", MaxLength);
        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri)
            || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
            throw new DomainValidationException(ErrorCodes.HomeContent.InvalidPartnerWebsite);

        Value = trimmed;
    }

    public static WebsiteUrl? FromNullable(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : new WebsiteUrl(value);

    object ISingleValueObject.GetRawValue() => Value;

    public override string ToString() => Value;
}
