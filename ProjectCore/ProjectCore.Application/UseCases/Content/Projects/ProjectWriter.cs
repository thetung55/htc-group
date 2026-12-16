using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Projects;

public sealed class ProjectWriter(
    IProjectRepository projectRepository,
    IProjectTypeRepository projectTypeRepository,
    IProjectAreaRangeRepository projectAreaRangeRepository,
    IMediaRepository mediaRepository,
    IHtmlSanitizer htmlSanitizer)
{
    public async Task ApplyAsync(Project project, ProjectInput input, Guid userId, CancellationToken cancellationToken)
    {
        if (!Enum.IsDefined(input.Kind))
            throw new DomainValidationException(ErrorCodes.Project.InvalidKind);
        if (input.AreaSqm is <= 0)
            throw new DomainValidationException(ErrorCodes.Project.InvalidArea);

        var slug = ContentSlugs.Resolve(input.Slug, input.Title);
        if (ContentSlugs.ReservedProjectSlugs.Contains(slug.Value))
            throw new SlugAlreadyExistsException(ErrorCodes.Project.SlugExists, slug.Value);
        if (await projectRepository.ExistsBySlugAsync(slug, project.Id, cancellationToken))
            throw new SlugAlreadyExistsException(ErrorCodes.Project.SlugExists, slug.Value);

        if (input.ProjectTypeId is { } projectTypeId)
        {
            var projectType = await projectTypeRepository.GetByIdAsync(projectTypeId, cancellationToken);
            if (projectType is null)
                throw new ContentNotFoundException(ErrorCodes.Project.TypeNotFound);
        }

        if (input.ProjectAreaRangeId is { } areaRangeId)
        {
            var areaRange = await projectAreaRangeRepository.GetByIdAsync(areaRangeId, cancellationToken)
                ?? throw new ContentNotFoundException(ErrorCodes.Project.AreaRangeNotFound);
            if (input.ProjectTypeId is null || areaRange.ProjectTypeId != input.ProjectTypeId.Value)
                throw new DomainValidationException(ErrorCodes.Project.AreaRangeTypeMismatch);
        }

        await mediaRepository.EnsureMediaExistAsync([input.CoverMediaId], cancellationToken, imagesOnly: true);

        project.UpdateDetails(
            input.Title,
            slug,
            input.Kind,
            input.Excerpt,
            htmlSanitizer.Sanitize(input.ContentHtml),
            input.ProjectTypeId,
            input.AreaSqm,
            input.IsSticky,
            userId,
            input.TitleEn,
            input.ExcerptEn,
            ContentLocale.SanitizeOptionalEnHtml(input.ContentHtmlEn, htmlSanitizer),
            input.ProjectAreaRangeId);
        project.SetCover(input.CoverMediaId);
        project.SetSeo(input.SeoTitle, input.SeoDescription, input.SeoTitleEn, input.SeoDescriptionEn);
        project.ApplyPublishing(input.Publish, input.PublishedAt, userId);
    }
}
