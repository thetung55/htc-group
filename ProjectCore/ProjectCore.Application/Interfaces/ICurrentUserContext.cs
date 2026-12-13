namespace ProjectCore.Application.Interfaces;

/// <summary>
/// Provides the current authenticated user and HTTP request context (safe to be null/unauthenticated outside HTTP requests).
/// </summary>
public interface ICurrentUserContext
{
    bool IsAuthenticated { get; }
    Guid? UserId { get; }
    string? UserName { get; }
    string? IpAddress { get; }
    string? UserAgent { get; }
    string? RequestPath { get; }
    string? HttpMethod { get; }
    string? TraceId { get; }
}
