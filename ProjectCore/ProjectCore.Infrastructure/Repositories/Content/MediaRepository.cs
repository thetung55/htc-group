using Microsoft.EntityFrameworkCore;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Infrastructure.Repositories;

namespace ProjectCore.Infrastructure.Repositories.Content;

public sealed class MediaRepository(ApplicationDbContext context, IMediaUrlResolver mediaUrls) : IMediaRepository
{
    public Task<Media?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => context.Media.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Media>> GetByIdsAsync(IEnumerable<Guid> ids, CancellationToken cancellationToken = default)
    {
        var list = ids.Distinct().ToList();
        return await context.Media.Where(x => list.Contains(x.Id)).ToListAsync(cancellationToken);
    }

    public Task<Media?> GetBySourceUrlAsync(string sourceUrl, CancellationToken cancellationToken = default)
        => context.Media.FirstOrDefaultAsync(x => x.SourceUrl == sourceUrl, cancellationToken);

    public Task<bool> ExistsByStoragePathAsync(string storagePath, CancellationToken cancellationToken = default)
        => context.Media.AnyAsync(x => x.StoragePath == storagePath, cancellationToken);

    public async Task<bool> IsInUseAsync(Media media, CancellationToken cancellationToken = default)
    {
        var id = media.Id;
        var url = mediaUrls.ToPublicUrl(media.StoragePath);
        var legacyUrl = MediaRules.DefaultPublicUrlPrefix + media.StoragePath.TrimStart('/');
        return await context.Products.AnyAsync(x => x.CoverMediaId == id
                || (x.ContentHtml != null && (x.ContentHtml.Contains(url) || x.ContentHtml.Contains(legacyUrl)))
                || (x.ContentHtmlEn != null && (x.ContentHtmlEn.Contains(url) || x.ContentHtmlEn.Contains(legacyUrl))), cancellationToken)
            || await context.ProductImages.AnyAsync(x => x.MediaId == id, cancellationToken)
            || await context.ProductCategories.AnyAsync(x => x.ImageMediaId == id, cancellationToken)
            || await context.Posts.AnyAsync(x => x.CoverMediaId == id
                || (x.ContentHtml != null && (x.ContentHtml.Contains(url) || x.ContentHtml.Contains(legacyUrl)))
                || (x.ContentHtmlEn != null && (x.ContentHtmlEn.Contains(url) || x.ContentHtmlEn.Contains(legacyUrl))), cancellationToken)
            || await context.Projects.AnyAsync(x => x.CoverMediaId == id
                || (x.ContentHtml != null && (x.ContentHtml.Contains(url) || x.ContentHtml.Contains(legacyUrl)))
                || (x.ContentHtmlEn != null && (x.ContentHtmlEn.Contains(url) || x.ContentHtmlEn.Contains(legacyUrl))), cancellationToken)
            || await context.DownloadFiles.AnyAsync(x => x.CoverMediaId == id || x.FileMediaId == id, cancellationToken)
            || await context.Banners.AnyAsync(x => x.MediaId == id, cancellationToken)
            || await context.Videos.AnyAsync(x => x.VideoMediaId == id || x.ThumbnailMediaId == id, cancellationToken)
            || await context.Partners.AnyAsync(x => x.LogoMediaId == id, cancellationToken)
            || await context.Testimonials.AnyAsync(x => x.AvatarMediaId == id, cancellationToken)
            || await context.SiteAppearances.AnyAsync(x => x.LightLogoMediaId == id || x.DarkLogoMediaId == id, cancellationToken);
    }

    public async Task DetachUsagesAsync(Guid mediaId, Guid updatedBy, CancellationToken cancellationToken = default)
    {
        var products = await context.Products.Include(x => x.Images)
            .Where(x => x.CoverMediaId == mediaId || x.Images.Any(i => i.MediaId == mediaId)).ToListAsync(cancellationToken);
        foreach (var product in products)
        {
            if (product.CoverMediaId == mediaId) product.SetCover(null);
            product.SetImages(product.Images.Where(i => i.MediaId != mediaId).OrderBy(i => i.SortOrder).Select(i => i.MediaId).ToList());
        }
        foreach (var category in await context.ProductCategories.Where(x => x.ImageMediaId == mediaId).ToListAsync(cancellationToken))
            category.SetImage(null, updatedBy);
        foreach (var post in await context.Posts.Where(x => x.CoverMediaId == mediaId).ToListAsync(cancellationToken))
            post.SetCover(null);
        foreach (var project in await context.Projects.Where(x => x.CoverMediaId == mediaId).ToListAsync(cancellationToken))
            project.SetCover(null);
        foreach (var file in await context.DownloadFiles.Where(x => x.CoverMediaId == mediaId || x.FileMediaId == mediaId).ToListAsync(cancellationToken))
        {
            if (file.CoverMediaId == mediaId) file.SetCover(null);
            if (file.FileMediaId == mediaId) file.SetFile(null, null, null, file.FileType);
        }
        foreach (var banner in await context.Banners.Where(x => x.MediaId == mediaId).ToListAsync(cancellationToken))
            banner.DetachMedia(updatedBy);
        foreach (var video in await context.Videos.Where(x => x.VideoMediaId == mediaId || x.ThumbnailMediaId == mediaId).ToListAsync(cancellationToken))
            video.DetachMedia(mediaId, updatedBy);
        foreach (var partner in await context.Partners.Where(x => x.LogoMediaId == mediaId).ToListAsync(cancellationToken))
            partner.DetachLogo(updatedBy);
        foreach (var testimonial in await context.Testimonials.Where(x => x.AvatarMediaId == mediaId).ToListAsync(cancellationToken))
            testimonial.DetachAvatar(updatedBy);
        foreach (var appearance in await context.SiteAppearances.Where(x => x.LightLogoMediaId == mediaId || x.DarkLogoMediaId == mediaId).ToListAsync(cancellationToken))
            appearance.DetachLogo(mediaId, updatedBy);

        // The change tracker must see the cleared references before the media is removed.
        context.ChangeTracker.DetectChanges();
    }

    public async Task AddAsync(Media media, CancellationToken cancellationToken = default)
        => await context.Media.AddAsync(media, cancellationToken);

    public void Remove(Media media) => context.Media.Remove(media);

    public async Task<(IEnumerable<Media> Data, int TotalCount)> GetDataAsync(MediaSearch search, CancellationToken cancellationToken = default)
    {
        var query = context.Media.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search.Keyword))
        {
            var k = SearchPattern.Contains(search.Keyword);
            query = query.Where(x => EF.Functions.ILike(x.FileName, k) || (x.AltText != null && EF.Functions.ILike(x.AltText, k)));
        }
        if (!string.IsNullOrWhiteSpace(search.MimeTypePrefix))
        {
            var prefix = SearchPattern.StartsWith(search.MimeTypePrefix);
            query = query.Where(x => EF.Functions.ILike(x.MimeType, prefix));
        }
        var (data, total) = await query.OrderByDescending(x => x.CreatedDate).ThenBy(x => x.Id).PageAsync(search, cancellationToken);
        return (data, total);
    }
}
