using ProjectCore.Domain.Errors;
using ProjectCore.Application.Common.Content;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Downloads;

public sealed class DownloadFileWriter(
    IDownloadFileRepository downloadFileRepository,
    IDownloadCategoryRepository categoryRepository,
    IMediaRepository mediaRepository)
{
    public async Task ApplyAsync(DownloadFile file, DownloadFileInput input, Guid userId, CancellationToken cancellationToken)
    {
        var slug = ContentSlugs.Resolve(input.Slug, input.Title);
        if (await downloadFileRepository.ExistsBySlugAsync(slug, file.Id, cancellationToken))
            throw new SlugAlreadyExistsException(ErrorCodes.Download.SlugExists, slug.Value);

        await mediaRepository.EnsureMediaExistAsync([input.CoverMediaId], cancellationToken, imagesOnly: true);
        await categoryRepository.EnsureCategoriesExistAsync(input.CategoryIds.Distinct().ToList(), cancellationToken);

        long? size = null;
        var type = input.FileType;
        if (input.FileMediaId is { } fileMediaId)
        {
            var media = await mediaRepository.GetByIdAsync(fileMediaId, cancellationToken)
                        ?? throw new ContentNotFoundException(ErrorCodes.Media.NotFound);
            size = media.SizeBytes;
            type ??= MediaRules.ToDownloadFileType(media.FileName);
        }
        if (type is { } t && !Enum.IsDefined(t)) throw new DomainValidationException(ErrorCodes.Download.InvalidFileType);

        file.UpdateDetails(input.Title, slug, input.SortOrder, userId, input.TitleEn);
        file.SetCover(input.CoverMediaId);
        file.SetFile(input.FileMediaId, size, input.ExternalUrl, type ?? DownloadFileType.Other);
        file.SetCategories(input.CategoryIds);
        file.ApplyPublishing(input.Publish, input.PublishedAt, userId);
    }
}
