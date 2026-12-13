namespace ProjectCore.Application.Abstractions.Authentication;

public interface IJwtTokenService
{
    TimeSpan RefreshTokenLifetime { get; }

    string GenerateAccessToken(
        Guid userId,
        string userName,
        string email,
        IReadOnlyList<string> permissions);

    /// <summary>
    /// Validates an expired access token's signature, issuer, audience, and algorithm,
    /// returning the subject user ID or <c>null</c> if invalid.
    /// </summary>
    Guid? ExtractUserIdFromExpiredToken(string token);
}
