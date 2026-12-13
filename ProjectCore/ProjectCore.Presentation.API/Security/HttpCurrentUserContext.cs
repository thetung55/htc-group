using System.Diagnostics;
using System.Security.Claims;
using ProjectCore.Application.Interfaces;

namespace ProjectCore.Presentation.API.Security;

public sealed class HttpCurrentUserContext(IHttpContextAccessor httpContextAccessor) : ICurrentUserContext
{
    private HttpContext? HttpContext => httpContextAccessor.HttpContext;

    public bool IsAuthenticated => HttpContext?.User?.Identity?.IsAuthenticated == true;

    public Guid? UserId
    {
        get
        {
            var raw = HttpContext?.User?.FindFirstValue(ClaimTypes.NameIdentifier);
            return Guid.TryParse(raw, out var id) ? id : null;
        }
    }

    public string? UserName => HttpContext?.User?.FindFirstValue(ClaimTypes.Name)
        ?? HttpContext?.User?.Identity?.Name;

    public string? IpAddress => HttpContext?.Connection?.RemoteIpAddress?.ToString();

    public string? UserAgent
    {
        get
        {
            var ua = HttpContext?.Request?.Headers.UserAgent.ToString();
            return string.IsNullOrWhiteSpace(ua) ? null : ua;
        }
    }

    public string? RequestPath => HttpContext?.Request?.Path.Value;

    public string? HttpMethod => HttpContext?.Request?.Method;

    public string? TraceId => Activity.Current?.TraceId.ToString() ?? HttpContext?.TraceIdentifier;
}
