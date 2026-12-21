using Microsoft.EntityFrameworkCore;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Infrastructure.Repositories;

namespace ProjectCore.Infrastructure.Repositories.Content;

public sealed class DownloadFileRepository(ApplicationDbContext context) : IDownloadFileRepository
{
    private IQueryable<DownloadFile> Full => context.DownloadFiles
        .Include(x => x.CoverMedia)
        .Include(x => x.FileMedia)
        .Include(x => x.Categories).ThenInclude(c => c.Category)
        .AsSplitQuery();

    public Task<DownloadFile?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => Full.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<DownloadFile?> GetByLegacyIdAsync(int legacyId, CancellationToken cancellationToken = default)
        => context.DownloadFiles.FirstOrDefaultAsync(x => x.LegacyId == legacyId, cancellationToken);

    public Task<bool> ExistsBySlugAsync(Slug slug, Guid? excludeId = null, CancellationToken cancellationToken = default)
        => context.DownloadFiles.AnyAsync(x => x.Slug == slug && (excludeId == null || x.Id != excludeId), cancellationToken);

    public async Task<(IEnumerable<DownloadFile> Data, int TotalCount)> GetDataAsync(DownloadFileSearch search, CancellationToken cancellationToken = default)
    {
        var query = Full.AsNoTracking().ApplyPublishFilters(search);
        if (search.CategoryId is { } categoryId) query = query.Where(x => x.Categories.Any(c => c.CategoryId == categoryId));
        if (!string.IsNullOrWhiteSpace(search.CategorySlug))
        {
            var slug = QueryExtensions.TryParseSlug(search.CategorySlug);
            if (slug is null) return ([], 0);
            query = query.Where(x => x.Categories.Any(c => c.Category!.Slug == slug));
        }
        if (!string.IsNullOrWhiteSpace(search.Keyword))
        {
            var k = SearchPattern.Contains(search.Keyword.Trim());
            query = query.Where(x => EF.Functions.ILike(x.Title, k));
        }
        if (!string.IsNullOrWhiteSpace(search.Title))
        {
            var title = SearchPattern.Contains(search.Title.Trim());
            query = query.Where(x => EF.Functions.ILike(x.Title, title));
        }
        if (search.FileType is { } fileType) query = query.Where(x => x.FileType == fileType);
        if (search.SizeFrom is { } sizeFrom) query = query.Where(x => x.FileSizeBytes >= sizeFrom);
        if (search.SizeTo is { } sizeTo) query = query.Where(x => x.FileSizeBytes <= sizeTo);
        if (search.DownloadsFrom is { } downloadsFrom) query = query.Where(x => x.DownloadCount >= downloadsFrom);
        if (search.DownloadsTo is { } downloadsTo) query = query.Where(x => x.DownloadCount <= downloadsTo);

        var desc = search.SortDescending;
        IQueryable<DownloadFile> sorted = search.SortBy switch
        {
            "Title" => query.OrderByKey(x => x.Title, desc).ThenBy(x => x.Id),
            "SortOrder" => query.OrderByKey(x => x.SortOrder, desc).ThenBy(x => x.Id),
            "FileType" => query.OrderByKey(x => x.FileType, desc).ThenBy(x => x.Id),
            "FileSizeBytes" => query.OrderByKey(x => x.FileSizeBytes, desc, x => x.FileSizeBytes == null).ThenBy(x => x.Id),
            "DownloadCount" => query.OrderByKey(x => x.DownloadCount, desc).ThenBy(x => x.Id),
            _ => query.SortPublishable(search),
        };
        var (data, total) = await sorted.PageAsync(search, cancellationToken);
        return (data, total);
    }

    public async Task AddAsync(DownloadFile file, CancellationToken cancellationToken = default)
        => await context.DownloadFiles.AddAsync(file, cancellationToken);

    public void Remove(DownloadFile file) => context.DownloadFiles.Remove(file);
}

public sealed class BannerRepository(ApplicationDbContext context) : IBannerRepository
{
    public Task<Banner?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => context.Banners.Include(x => x.Media).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Banner>> GetAllAsync(bool activeOnly, CancellationToken cancellationToken = default)
        => await context.Banners.Include(x => x.Media).AsNoTracking()
            .Where(x => !activeOnly || x.IsActive)
            .OrderBy(x => x.SortOrder).ThenBy(x => x.CreatedDate)
            .ToListAsync(cancellationToken);

    public async Task AddAsync(Banner banner, CancellationToken cancellationToken = default)
        => await context.Banners.AddAsync(banner, cancellationToken);

    public void Remove(Banner banner) => context.Banners.Remove(banner);
}

public sealed class VideoRepository(ApplicationDbContext context) : IVideoRepository
{
    public Task<Video?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => context.Videos.Include(x => x.VideoMedia).Include(x => x.ThumbnailMedia)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Video>> GetAllAsync(bool activeOnly, CancellationToken cancellationToken = default)
        => await context.Videos.Include(x => x.VideoMedia).Include(x => x.ThumbnailMedia).AsNoTracking()
            .Where(x => !activeOnly || x.IsActive)
            .OrderBy(x => x.SortOrder).ThenBy(x => x.CreatedDate)
            .ToListAsync(cancellationToken);

    public async Task AddAsync(Video video, CancellationToken cancellationToken = default)
        => await context.Videos.AddAsync(video, cancellationToken);

    public void Remove(Video video) => context.Videos.Remove(video);
}

public sealed class PartnerRepository(ApplicationDbContext context) : IPartnerRepository
{
    public Task<Partner?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => context.Partners.Include(x => x.LogoMedia).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Partner>> GetAllAsync(bool activeOnly, CancellationToken cancellationToken = default)
        => await context.Partners.Include(x => x.LogoMedia).AsNoTracking()
            .Where(x => !activeOnly || x.IsActive)
            .OrderBy(x => x.SortOrder).ThenBy(x => x.Id)
            .ToListAsync(cancellationToken);

    public async Task AddAsync(Partner partner, CancellationToken cancellationToken = default)
        => await context.Partners.AddAsync(partner, cancellationToken);

    public void Remove(Partner partner) => context.Partners.Remove(partner);
}

public sealed class TestimonialRepository(ApplicationDbContext context) : ITestimonialRepository
{
    public Task<Testimonial?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => context.Testimonials.Include(x => x.AvatarMedia).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Testimonial>> GetAllAsync(bool activeOnly, CancellationToken cancellationToken = default)
        => await context.Testimonials.Include(x => x.AvatarMedia).AsNoTracking()
            .Where(x => !activeOnly || x.IsActive)
            .OrderBy(x => x.SortOrder).ThenBy(x => x.Id)
            .ToListAsync(cancellationToken);

    public async Task AddAsync(Testimonial testimonial, CancellationToken cancellationToken = default)
        => await context.Testimonials.AddAsync(testimonial, cancellationToken);

    public void Remove(Testimonial testimonial) => context.Testimonials.Remove(testimonial);
}

public sealed class SiteAppearanceRepository(ApplicationDbContext context) : ISiteAppearanceRepository
{
    public Task<SiteAppearance?> GetAsync(CancellationToken cancellationToken = default)
        => context.SiteAppearances
            .Include(x => x.LightLogoMedia)
            .Include(x => x.DarkLogoMedia)
            .FirstOrDefaultAsync(x => x.Id == SiteAppearance.SingletonId, cancellationToken);

    public async Task AddAsync(SiteAppearance appearance, CancellationToken cancellationToken = default)
        => await context.SiteAppearances.AddAsync(appearance, cancellationToken);
}

public sealed class ContactMessageRepository(ApplicationDbContext context) : IContactMessageRepository
{
    public Task<ContactMessage?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => context.ContactMessages.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public async Task<(IEnumerable<ContactMessage> Data, int TotalCount)> GetDataAsync(ContactMessageSearch search, CancellationToken cancellationToken = default)
    {
        var query = context.ContactMessages.AsNoTracking();
        if (search.MessageStatus is { } status) query = query.Where(x => x.MessageStatus == status);
        if (!string.IsNullOrWhiteSpace(search.FullName))
        {
            var fullName = SearchPattern.Contains(search.FullName.Trim());
            query = query.Where(x => EF.Functions.ILike(x.FullName, fullName));
        }
        if (!string.IsNullOrWhiteSpace(search.Company))
        {
            var company = SearchPattern.Contains(search.Company.Trim());
            query = query.Where(x => x.Company != null && EF.Functions.ILike(x.Company, company));
        }
        if (!string.IsNullOrWhiteSpace(search.Email))
        {
            var email = SearchPattern.Contains(search.Email.Trim());
            query = query.Where(x => EF.Functions.ILike(x.Email, email));
        }
        if (!string.IsNullOrWhiteSpace(search.Phone))
        {
            var phone = SearchPattern.Contains(search.Phone.Trim());
            query = query.Where(x => x.Phone != null && EF.Functions.ILike(x.Phone, phone));
        }
        if (!string.IsNullOrWhiteSpace(search.Message))
        {
            var message = SearchPattern.Contains(search.Message.Trim());
            query = query.Where(x => x.Message != null && EF.Functions.ILike(x.Message, message));
        }
        if (search.CreatedFrom is { } createdFrom)
        {
            var fromUtc = createdFrom.AsUtc();
            query = query.Where(x => x.CreatedDate >= fromUtc);
        }
        if (search.CreatedTo is { } createdTo)
        {
            var toUtc = createdTo.AsUtc();
            query = query.Where(x => x.CreatedDate <= toUtc);
        }
        if (!string.IsNullOrWhiteSpace(search.Keyword))
        {
            var k = SearchPattern.Contains(search.Keyword.Trim());
            query = query.Where(x => EF.Functions.ILike(x.FullName, k) || EF.Functions.ILike(x.Email, k)
                                     || (x.Phone != null && EF.Functions.ILike(x.Phone, k))
                                     || (x.Company != null && EF.Functions.ILike(x.Company, k)));
        }
        var desc = search.SortDescending;
        var sorted = search.SortBy switch
        {
            "FullName" => query.OrderByKey(x => x.FullName, desc),
            "Email" => query.OrderByKey(x => x.Email, desc),
            "MessageStatus" => query.OrderByKey(x => x.MessageStatus, desc),
            "CreatedDate" => query.OrderByKey(x => x.CreatedDate, desc),
            _ => query.OrderByDescending(x => x.CreatedDate),
        };
        var (data, total) = await sorted.ThenBy(x => x.Id).PageAsync(search, cancellationToken);
        return (data, total);
    }

    public async Task AddAsync(ContactMessage message, CancellationToken cancellationToken = default)
        => await context.ContactMessages.AddAsync(message, cancellationToken);
}
