using System.Diagnostics;

namespace ProjectCore.Application.Diagnostics;

/// <summary>
/// Spans for work that does not start from an HTTP request (background jobs, CLI, startup seed).
/// Each run becomes its own trace, so its logs, SQL and audit rows share one TraceId.
/// </summary>
public static class AppTracing
{
    public const string SourceName = "ProjectCore";

    private static readonly ActivitySource Source = new(SourceName);

    /// <summary>Null when nothing listens to <see cref="SourceName"/>.</summary>
    public static Activity? Start(string name) => Source.StartActivity(name);

    public static void RecordFailure(this Activity? activity, Exception exception)
    {
        activity?.AddException(exception);
        activity?.SetStatus(ActivityStatusCode.Error, exception.GetType().Name);
    }
}
