using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.Common.Content;

internal static class ContentValidation
{
    /// <summary>Throws <see cref="ContentNotFoundException"/> when a referenced media id does not exist.</summary>
    public static async Task EnsureMediaExistAsync(this IMediaRepository repository, IEnumerable<Guid?> ids,
        CancellationToken cancellationToken, bool imagesOnly = false)
    {
        var wanted = ids.Where(x => x.HasValue).Select(x => x!.Value).Distinct().ToList();
        if (wanted.Count == 0) return;
        var found = await repository.GetByIdsAsync(wanted, cancellationToken);
        var missing = wanted.Except(found.Select(m => m.Id)).FirstOrDefault();
        if (missing != Guid.Empty) throw new ContentNotFoundException(ErrorCodes.Media.SelectedNotFound);
        if (imagesOnly && found.FirstOrDefault(m => !m.IsImage) is { } notImage)
            throw new InvalidMediaException(ErrorCodes.Media.NotImage, notImage.FileName);
    }

    public static async Task EnsureCategoriesExistAsync<T>(this ICategoryRepository<T> repository, IReadOnlyCollection<Guid> ids,
        CancellationToken cancellationToken) where T : CategoryBase
    {
        if (ids.Count == 0) return;
        var found = await repository.GetExistingIdsAsync(ids, cancellationToken);
        var missing = ids.Except(found).FirstOrDefault();
        if (missing != Guid.Empty) throw new ContentNotFoundException(ErrorCodes.Category.SelectedNotFound, CategoryRepositories.EntityName<T>());
    }
}
