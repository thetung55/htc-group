using System.Diagnostics;

namespace ProjectCore.Presentation.API.Middleware;

/// <summary>Adds <c>X-Trace-Id</c> to every response, so a request can be looked up in Grafana and in the audit log.</summary>
public sealed class TraceIdHeaderMiddleware(RequestDelegate next)
{
    public const string HeaderName = "X-Trace-Id";

    public Task InvokeAsync(HttpContext context)
    {
        if (Activity.Current is { } activity)
        {
            var traceId = activity.TraceId.ToString();
            // Set when the response starts: ExceptionMiddleware clears the headers written before an error.
            context.Response.OnStarting(() =>
            {
                context.Response.Headers[HeaderName] = traceId;
                return Task.CompletedTask;
            });
        }

        return next(context);
    }
}
