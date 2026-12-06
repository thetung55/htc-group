using ProjectCore.Domain.Entities.Content;

namespace ProjectCore.Application.Common.Content;

internal static class PublishingExtensions
{
    /// <summary>Apply the publish flag from an editor form. Editors may publish themselves (Q-026).</summary>
    public static void ApplyPublishing(this PublishableEntity entity, bool publish, DateTime? publishedAt, Guid userId)
    {
        if (publish) entity.Publish(publishedAt?.ToUniversalTime(), userId);
        else if (entity.IsPublished) entity.Unpublish(userId);
    }
}
