using System.Diagnostics;
using OpenTelemetry.Trace;

namespace ProjectCore.Presentation.API.Observability;

/// <summary>
/// Drops traces that would contain only one outgoing call, such as the SQL of a job polling an empty queue.
/// Used for root spans only: calls made inside a request or a job run follow their parent.
/// </summary>
public sealed class RootSpanSampler : Sampler
{
    public override SamplingResult ShouldSample(in SamplingParameters samplingParameters)
        => new(samplingParameters.Kind == ActivityKind.Client
            ? SamplingDecision.Drop
            : SamplingDecision.RecordAndSample);
}
