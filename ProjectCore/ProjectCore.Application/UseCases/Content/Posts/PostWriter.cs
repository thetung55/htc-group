using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Errors;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Posts;

public sealed class PostWriter(
    IPostRepository postRepository,
    IProjectRepository projectRepository,
    IPostCategoryRepository categoryRepository,
    IMediaRepository mediaRepository,
    IHtmlSanitizer htmlSanitizer)
{
    public async Task ApplyAsync(Post post, PostInput input, Guid userId, CancellationToken cancellationToken)
    {
        if (!Enum.IsDefined(input.Type) || input.Type.IsLegacyProjectType())
            throw new DomainValidationException(ErrorCodes.Post.InvalidType);
        var slug = ContentSlugs.Resolve(input.Slug, input.Title);
        if (ContentSlugs.ReservedPostSlugs.Contains(slug.Value)
            || await projectRepository.IsLegacySlugReservedAsync(slug, cancellationToken))
            throw new BusinessRuleException(ErrorCodes.Post.SlugReserved, slug.Value);
        if (await postRepository.ExistsBySlugAsync(slug, post.Id, cancellationToken))
            throw new SlugAlreadyExistsException(ErrorCodes.Post.SlugExists, slug.Value);

        await mediaRepository.EnsureMediaExistAsync([input.CoverMediaId], cancellationToken, imagesOnly: true);
        await categoryRepository.EnsureCategoriesExistAsync(input.CategoryIds.Distinct().ToList(), cancellationToken);

        post.UpdateDetails(
            input.Title,
            slug,
            input.Type,
            input.Excerpt,
            htmlSanitizer.Sanitize(input.ContentHtml),
            input.IsSticky,
            userId,
            input.TitleEn,
            input.ExcerptEn,
            ContentLocale.SanitizeOptionalEnHtml(input.ContentHtmlEn, htmlSanitizer));
        post.SetCover(input.CoverMediaId);
        post.SetCategories(input.CategoryIds);
        post.SetSeo(input.SeoTitle, input.SeoDescription, input.SeoTitleEn, input.SeoDescriptionEn);
        post.ApplyPublishing(input.Publish, input.PublishedAt, userId);
    }
}
