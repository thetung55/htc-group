using ProjectCore.Domain.Errors;

namespace ProjectCore.Domain.Exceptions;

public abstract class PermissionException(ErrorDefinition error, params object?[] args) : DomainException(error, args);

public sealed class PermissionNotFoundException(IEnumerable<Guid> missingIds)
    : PermissionException(ErrorCodes.Permission.NotFound, string.Join(", ", missingIds));
