using System.Globalization;

namespace ProjectCore.Domain.Errors;

/// <summary>Error category; the API maps it to an HTTP status code.</summary>
public enum ErrorKind
{
    /// <summary>Invalid input → 400.</summary>
    Validation,
    /// <summary>Business rule violated → 400.</summary>
    BusinessRule,
    /// <summary>Resource does not exist → 404.</summary>
    NotFound,
    /// <summary>Duplicate / conflicting state → 409.</summary>
    Conflict,
    /// <summary>Not logged in / bad credentials / expired token → 401.</summary>
    Unauthorized,
    /// <summary>Logged in but not allowed → 403.</summary>
    Forbidden,
    /// <summary>Rate limit hit → 429.</summary>
    TooManyRequests,
    /// <summary>Upstream provider returned an invalid or failed response → 502.</summary>
    BadGateway,
    /// <summary>Optional server feature/provider not configured → 503.</summary>
    ServiceUnavailable,
    /// <summary>Upstream provider timed out → 504.</summary>
    GatewayTimeout,
    /// <summary>Unexpected server error → 500.</summary>
    Internal,
}

/// <summary>
/// One error of the catalog: numeric code (unique, inside its module range), kind and Vietnamese
/// message template (<see cref="string.Format(string, object?[])"/> placeholders {0}, {1}…).
/// </summary>
public sealed record ErrorDefinition(int Code, ErrorKind Kind, string Message)
{
    public string Format(params object?[] args)
        => args.Length == 0 ? Message : string.Format(CultureInfo.InvariantCulture, Message, args);

    public override string ToString() => $"{Code} {Message}";
}

/// <summary>Declares the code range of a module group in <see cref="ErrorCodes"/>.</summary>
[AttributeUsage(AttributeTargets.Class)]
public sealed class ErrorRangeAttribute(int from, int to, string module) : Attribute
{
    public int From { get; } = from;
    public int To { get; } = to;
    /// <summary>Module name for documentation (e.g. "Người dùng").</summary>
    public string Module { get; } = module;
}
