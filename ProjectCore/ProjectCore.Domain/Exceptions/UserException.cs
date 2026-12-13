using ProjectCore.Domain.Errors;

namespace ProjectCore.Domain.Exceptions;

public abstract class UserDomainException(ErrorDefinition error, params object?[] args) : DomainException(error, args);

public sealed class UserAlreadyHasRoleException() : UserDomainException(ErrorCodes.User.AlreadyHasRole);

public sealed class UserDoesNotHaveRoleException() : UserDomainException(ErrorCodes.User.DoesNotHaveRole);

public sealed class UserMustHaveAtLeastOneRoleException() : UserDomainException(ErrorCodes.User.MustHaveRole);

public sealed class UserEmailAlreadyExistsException(string email) : UserDomainException(ErrorCodes.User.EmailExists, email);

public sealed class UserNameAlreadyExistsException(string userName) : UserDomainException(ErrorCodes.User.UserNameExists, userName);

/// <summary>Removing the administrator role (or deleting the user) would leave no administrator.</summary>
public sealed class LastAdminException() : UserDomainException(ErrorCodes.User.LastAdmin);

public sealed class UserNotFoundException() : UserDomainException(ErrorCodes.User.NotFound);

public sealed class InvalidLoginException() : DomainException(ErrorCodes.Auth.InvalidLogin);

public sealed class UnauthenticatedException() : DomainException(ErrorCodes.Auth.Unauthenticated);

public sealed class InvalidAccessTokenException() : DomainException(ErrorCodes.Auth.InvalidAccessToken);

public sealed class InvalidRefreshTokenException() : DomainException(ErrorCodes.Auth.InvalidRefreshToken);

public sealed class InvalidPasswordResetTokenException() : DomainException(ErrorCodes.Auth.InvalidResetToken);

public sealed class WrongCurrentPasswordException() : DomainException(ErrorCodes.Auth.WrongCurrentPassword);

public sealed class SamePasswordException() : DomainException(ErrorCodes.Auth.SamePassword);

public sealed class RegistrationDisabledException() : DomainException(ErrorCodes.Auth.RegistrationDisabled);
