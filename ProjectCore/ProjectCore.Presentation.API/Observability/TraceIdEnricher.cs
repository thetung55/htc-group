using Serilog.Core;
using Serilog.Events;

namespace ProjectCore.Presentation.API.Observability;

/// <summary>
/// Copies the trace and span ids of a log event into properties: the Loki sink only writes properties,
/// and Grafana links logs to traces through the "TraceId" field.
/// </summary>
public sealed class TraceIdEnricher : ILogEventEnricher
{
    public void Enrich(LogEvent logEvent, ILogEventPropertyFactory propertyFactory)
    {
        if (logEvent.TraceId is { } traceId)
            logEvent.AddPropertyIfAbsent(propertyFactory.CreateProperty("TraceId", traceId.ToHexString()));
        if (logEvent.SpanId is { } spanId)
            logEvent.AddPropertyIfAbsent(propertyFactory.CreateProperty("SpanId", spanId.ToHexString()));
    }
}
