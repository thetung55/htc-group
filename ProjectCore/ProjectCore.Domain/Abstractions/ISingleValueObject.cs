namespace ProjectCore.Domain.Abstractions;

/// <summary>
/// Marker for single-value DDD Value Objects whose scalar representation can be unwrapped
/// for cross-cutting concerns such as audit logging.
/// </summary>
public interface ISingleValueObject
{
    object GetRawValue();
}
