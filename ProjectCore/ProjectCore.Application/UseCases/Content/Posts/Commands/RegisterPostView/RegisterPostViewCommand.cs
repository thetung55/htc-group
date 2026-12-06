using MediatR;

namespace ProjectCore.Application.UseCases.Content.Posts.Commands.RegisterPostView;

/// <summary>Counts a view of a published post; one count per client per 30 minutes. Returns the view count.</summary>
public sealed class RegisterPostViewCommand : IRequest<long>
{
    public string Slug { get; init; } = default!;
    /// <summary>Anonymous client identifier (e.g. hashed IP + user agent).</summary>
    public string ClientKey { get; init; } = default!;
}
