using ProjectCore.Domain.Errors;

namespace ProjectCore.Domain.Exceptions;

/// <summary>
/// Base of all expected (business) errors. Carries an <see cref="ErrorDefinition"/> from
/// <see cref="ErrorCodes"/>: the code and kind go to the API response, the message is the
/// Vietnamese template filled with <paramref name="args"/>.
/// </summary>
public abstract class DomainException : Exception
{
    public ErrorDefinition Error { get; }

    protected DomainException(ErrorDefinition error, params object?[] args)
        : base(error.Format(args))
    {
        Error = error;
    }
}

/// <summary>Invalid value in an entity or value object (required, length, format…) → 400.</summary>
public sealed class DomainValidationException(ErrorDefinition error, params object?[] args) : DomainException(error, args);

/// <summary>A business rule without a dedicated exception type was violated (kind from the definition).</summary>
public sealed class BusinessRuleException(ErrorDefinition error, params object?[] args) : DomainException(error, args);
