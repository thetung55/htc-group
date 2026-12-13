using ProjectCore.Application.Abstractions.Clock;

namespace ProjectCore.Infrastructure.Clock;

internal sealed class DateTimeProvider : IDateTimeProvider
{
    public DateTime UtcNow => DateTime.UtcNow;
}
