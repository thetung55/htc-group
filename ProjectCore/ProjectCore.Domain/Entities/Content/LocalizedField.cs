using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.Entities.Content;

/// <summary>
/// Normalization rules for optional English (*En) content columns:
/// - null: preserve existing value (supports legacy / partial update requests)
/// - empty or whitespace: explicitly clear translation to null
/// - non-empty: trim and validate with the same max length as the Vietnamese column
/// </summary>
public static class LocalizedField
{
    public static string? Resolve(string? incoming, string? existing, string fieldLabel, int maxLength)
    {
        if (incoming is null) return existing;
        if (string.IsNullOrWhiteSpace(incoming)) return null;
        var trimmed = incoming.Trim();
        if (trimmed.Length > maxLength)
            throw new DomainValidationException(ErrorCodes.Common.MaxLength, fieldLabel, maxLength);
        return trimmed;
    }

    public static string? ResolveHtml(string? incomingSanitized, string? existing)
    {
        if (incomingSanitized is null) return existing;
        return string.IsNullOrWhiteSpace(incomingSanitized) ? null : incomingSanitized;
    }
}
