using ProjectCore.Domain.Enums;
using ProjectCore.Domain.ValueObjects.User;

namespace ProjectCore.Domain.Entities.Content;

/// <summary>Message sent from the contact form. Phase 1: stored in the database only (Q-002).</summary>
public class ContactMessage : DomainEntity<Guid>
{
    public string FullName { get; private set; } = default!;
    public string Email { get; private set; } = default!;
    public string? Phone { get; private set; }
    public string? Company { get; private set; }
    public string? Message { get; private set; }
    public ContactMessageStatus MessageStatus { get; private set; } = ContactMessageStatus.New;
    public string? SourcePage { get; private set; }
    /// <summary>SHA-256 of the client IP — kept for abuse investigation without storing the raw IP.</summary>
    public string? IpHash { get; private set; }
    public string? UserAgent { get; private set; }

    protected ContactMessage() { }

    /// <param name="createdBy">Anonymous submissions use <see cref="SystemAccount.Id"/>.</param>
    public ContactMessage(Guid id, string fullName, string email, string? phone, string? company, string? message,
        string? sourcePage, string? ipHash, string? userAgent, Guid createdBy) : base(id, createdBy)
    {
        // Required fields observed on the original form: Họ tên*, Email* (BR-001…003).
        if (string.IsNullOrWhiteSpace(fullName)) throw new ArgumentException("Full name is required.");
        if (fullName.Trim().Length > 150) throw new ArgumentException("Full name must be at most 150 characters.");

        FullName = fullName.Trim();
        Email = new Email(email).Value;
        Phone = Limit(phone, 30, "Phone");
        Company = Limit(company, 200, "Company");
        Message = Limit(message, 4000, "Message");
        SourcePage = Limit(sourcePage, 500, "Source page");
        IpHash = ipHash;
        UserAgent = userAgent is { Length: > 500 } ? userAgent[..500] : userAgent;
    }

    public void ChangeStatus(ContactMessageStatus status, Guid updatedBy)
    {
        MessageStatus = status;
        MarkUpdated(updatedBy);
    }

    private static string? Limit(string? value, int max, string field)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var v = value.Trim();
        if (v.Length > max) throw new ArgumentException($"{field} must be at most {max} characters.");
        return v;
    }
}
