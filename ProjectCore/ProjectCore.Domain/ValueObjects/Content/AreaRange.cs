using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.ValueObjects.Content;

/// <summary>Inclusive positive area interval in square meters (0 &lt; MinSqm &lt; MaxSqm).</summary>
public sealed record AreaRange
{
    public decimal MinSqm { get; }
    public decimal MaxSqm { get; }

    public AreaRange(decimal minSqm, decimal maxSqm)
    {
        if (minSqm <= 0 || maxSqm <= 0)
            throw new DomainValidationException(ErrorCodes.Project.InvalidAreaRangeBounds);
        if (minSqm >= maxSqm)
            throw new DomainValidationException(ErrorCodes.Project.InvalidAreaRangeOrder);

        MinSqm = minSqm;
        MaxSqm = maxSqm;
    }

    public bool Contains(decimal areaSqm) => areaSqm >= MinSqm && areaSqm <= MaxSqm;
}
