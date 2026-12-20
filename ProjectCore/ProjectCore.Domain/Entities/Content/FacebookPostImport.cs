using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.Entities.Content;

/// <summary>
/// A fanpage post announced by a Facebook webhook, waiting to become (or already turned into) a draft news post.
/// One row per Facebook post: Facebook may deliver the same event several times.
/// </summary>
public class FacebookPostImport : IAggregateRoot
{
    public const int FacebookPostIdMaxLength = 100;
    public const int LastErrorMaxLength = 1000;

    /// <summary>Wait after each failed attempt (about 2.5 days in total, enough to replace an expired token).</summary>
    private static readonly TimeSpan[] RetryDelays =
    [
        TimeSpan.FromMinutes(1), TimeSpan.FromMinutes(5), TimeSpan.FromMinutes(30), TimeSpan.FromHours(2),
        TimeSpan.FromHours(10), TimeSpan.FromHours(24), TimeSpan.FromHours(24),
    ];

    public Guid Id { get; private set; }
    /// <summary>"{pageId}_{postId}" as sent by Facebook.</summary>
    public string FacebookPostId { get; private set; } = default!;
    public DateTime ReceivedAt { get; private set; }
    public FacebookImportStatus Status { get; private set; } = FacebookImportStatus.Pending;
    public int FailedAttempts { get; private set; }
    public DateTime NextAttemptAt { get; private set; }
    public string? LastError { get; private set; }
    public DateTime? CompletedAt { get; private set; }
    /// <summary>The created post; null until completed, or when an admin deleted the post later.</summary>
    public Guid? PostId { get; private set; }
    public Post? Post { get; private set; }

    protected FacebookPostImport() { }

    public FacebookPostImport(Guid id, string facebookPostId, DateTime receivedAt)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(facebookPostId);
        Id = id;
        FacebookPostId = facebookPostId;
        ReceivedAt = receivedAt;
        NextAttemptAt = receivedAt;
    }

    public bool IsLastAttempt => FailedAttempts >= RetryDelays.Length;

    public void Complete(Guid postId, DateTime now)
    {
        Status = FacebookImportStatus.Completed;
        PostId = postId;
        CompletedAt = now;
        LastError = null;
    }

    /// <summary>Admin request: try again now, with all retries available.</summary>
    public void Retry(DateTime now)
    {
        if (Status == FacebookImportStatus.Completed) throw new BusinessRuleException(ErrorCodes.Facebook.AlreadyImported);
        Status = FacebookImportStatus.Pending;
        FailedAttempts = 0;
        NextAttemptAt = now;
    }

    /// <summary>Schedules the next retry, or gives up after the last one.</summary>
    public void RecordFailure(string error, DateTime now)
    {
        if (Status != FacebookImportStatus.Pending) return;

        LastError = error.Length > LastErrorMaxLength ? error[..LastErrorMaxLength] : error;
        if (IsLastAttempt) Status = FacebookImportStatus.Failed;
        else NextAttemptAt = now + RetryDelays[FailedAttempts];
        FailedAttempts++;
    }
}
