using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.ContactMessages.Commands.SubmitContactMessage;

/// <summary>Public contact form. Phase 1 stores the message only (Q-002).</summary>
public sealed class SubmitContactMessageCommand : ICommand<Guid>
{
    public string FullName { get; init; } = default!;
    public string Email { get; init; } = default!;
    public string? Phone { get; init; }
    public string? Company { get; init; }
    public string? Message { get; init; }
    public string? SourcePage { get; init; }
    public string? IpHash { get; init; }
    public string? UserAgent { get; init; }
}
