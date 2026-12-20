using System.Collections.Concurrent;
using System.Diagnostics;
using OpenTelemetry;
using Serilog.Core;
using Serilog.Events;

namespace ProjectCore.Tests.Observability;

/// <summary>Keeps every log event the API writes.</summary>
public sealed class CapturedLogs : ILogEventSink
{
    private readonly ConcurrentQueue<LogEvent> _events = new();

    public IReadOnlyCollection<LogEvent> All => _events;

    public void Emit(LogEvent logEvent) => _events.Enqueue(logEvent);

    public IReadOnlyList<LogEvent> OfTrace(string traceId)
        => _events.Where(e => e.Properties.TryGetValue("TraceId", out var v) && v is ScalarValue { Value: string id } && id == traceId).ToList();
}

/// <summary>Keeps every span that would be exported to Tempo.</summary>
public sealed class CapturedSpans : BaseProcessor<Activity>
{
    private readonly ConcurrentQueue<Activity> _spans = new();

    public IReadOnlyCollection<Activity> All => _spans;

    public override void OnEnd(Activity data)
    {
        if (data.Recorded) _spans.Enqueue(data);
    }

    public IReadOnlyList<Activity> OfTrace(string traceId)
        => _spans.Where(s => s.TraceId.ToString() == traceId).ToList();
}
