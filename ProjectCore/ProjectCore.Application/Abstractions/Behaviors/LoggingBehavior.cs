using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Exceptions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Application.Abstractions.Behaviors;

/// <summary>
/// MediatR pipeline behavior that logs every request/response with EventId and timing.
/// Sits between the caller and the handler — no changes needed in individual handlers.
/// </summary>
public sealed class LoggingBehavior<TRequest, TResponse>(
    ILogger<LoggingBehavior<TRequest, TResponse>> logger)
    : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    public async Task<TResponse> Handle(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken)
    {
        var requestName = typeof(TRequest).Name;

        logger.LogInformation(LogEvents.RequestStarted,
            "[START] Request={Request}", requestName);

        var sw = System.Diagnostics.Stopwatch.StartNew();
        try
        {
            var response = await next();
            sw.Stop();

            logger.LogInformation(LogEvents.RequestCompleted,
                "[END] Request={Request} ElapsedMs={ElapsedMs}",
                requestName, sw.ElapsedMilliseconds);

            return response;
        }
        catch (Exception ex) when (ex is DomainException or RequestValidationException)
        {
            // Expected refusals (wrong password, duplicate slug…) are not faults; ExceptionMiddleware sets the final level.
            logger.LogWarning(LogEvents.RequestRejected,
                "[REJECTED] Request={Request} ElapsedMs={ElapsedMs} ExceptionType={ExceptionType} Error={ErrorMessage}",
                requestName, sw.ElapsedMilliseconds, ex.GetType().Name, ex.Message);
            throw;
        }
        catch (Exception ex)
        {
            sw.Stop();
            logger.LogError(LogEvents.RequestFailed, ex,
                "[FAIL] Request={Request} ElapsedMs={ElapsedMs} Error={ErrorMessage}",
                requestName, sw.ElapsedMilliseconds, ex.Message);
            throw;
        }
    }
}
