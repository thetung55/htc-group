using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Errors;
using System.Text.Json;
using System.Text.RegularExpressions;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Domain.ValueObjects.Content;
using MediaEntity = ProjectCore.Domain.Entities.Content.Media;

namespace ProjectCore.Application.UseCases.Content.Import.Commands.ImportLegacyContent;

public sealed partial class ImportLegacyContentHandler(
    IMediaRepository mediaRepository,
    CategoryRepositories categories,
    IProductRepository productRepository,
    IPostRepository postRepository,
    IProjectRepository projectRepository,
    IDownloadFileRepository downloadFileRepository,
    IBannerRepository bannerRepository,
    IVideoRepository videoRepository,
    IFileStorage fileStorage,
    IMediaUrlResolver mediaUrls,
    IHtmlSanitizer htmlSanitizer,
    IUnitOfWork unitOfWork,
    ILogger<ImportLegacyContentHandler> logger) : ICommandHandler<ImportLegacyContentCommand, ImportLegacyContentResult>
{
    private const string UploadsMarker = "/wp-content/uploads/";
    private static readonly JsonSerializerOptions Json = new() { PropertyNameCaseInsensitive = true };
    private static readonly Guid System = SystemAccount.Id;

    // Older posts link to the same uploads through the site's former domain htc-light.vn.
    [GeneratedRegex(@"(?:https?://(?:www\.)?(?:t-design\.vn|htc-light\.vn))?/wp-content/uploads/[^""'\s)<>]+", RegexOptions.IgnoreCase)]
    private static partial Regex UploadUrlRegex();

    [GeneratedRegex(@"\s(?:srcset|sizes)\s*=\s*(?:""[^""]*""|'[^']*')", RegexOptions.IgnoreCase)]
    private static partial Regex SrcsetRegex();

    [GeneratedRegex(@"-\d+x\d+(?=\.[a-z0-9]+$)", RegexOptions.IgnoreCase)]
    private static partial Regex SizeSuffixRegex();

    private string _root = default!;
    private Dictionary<string, LegacyManifestEntry> _manifest = new(StringComparer.OrdinalIgnoreCase);
    private readonly Dictionary<string, MediaEntity?> _mediaCache = new(StringComparer.OrdinalIgnoreCase);
    private ImportLegacyContentResult _result = new();

    public async Task<ImportLegacyContentResult> Handle(ImportLegacyContentCommand command, CancellationToken cancellationToken)
    {
        _root = Path.GetFullPath(command.SourceDirectory);
        var normalized = Path.Combine(_root, "normalized");
        if (!Directory.Exists(normalized))
            throw new DomainValidationException(ErrorCodes.Import.FolderNotFound, "normalized");

        _result = new ImportLegacyContentResult();
        logger.LogInformation(LogEvents.ImportStarted, "Legacy import started. Source={Source}", _root);

        _manifest = Read<List<LegacyManifestEntry>>("media-manifest.json")
            .GroupBy(m => Normalize(m.Url), StringComparer.OrdinalIgnoreCase)
            .ToDictionary(g => g.Key, g => g.OrderBy(m => m.Status == "404" ? 1 : 0).First(), StringComparer.OrdinalIgnoreCase);

        var productCats = await ImportCategoriesAsync(categories.Products, "productCategories.json", "Product categories",
            (c, slug) => new ProductCategory(Guid.NewGuid(), c.Name, slug, System, c.WpId),
            async (entity, c) =>
            {
                var image = await GetMediaAsync(c.ImageUrl, null, cancellationToken);
                entity.SetImage(image?.Id, System);
            }, cancellationToken);
        var postCats = await ImportCategoriesAsync(categories.Posts, "postCategories.json", "Post categories",
            (c, slug) => new PostCategory(Guid.NewGuid(), c.Name, slug, System, c.WpId), null, cancellationToken);
        var downloadCats = await ImportCategoriesAsync(categories.Downloads, "downloadCategories.json", "Download categories",
            (c, slug) => new DownloadCategory(Guid.NewGuid(), c.Name, slug, System, c.WpId), null, cancellationToken);

        await ImportProductsAsync(productCats, cancellationToken);
        await ImportPostsAsync(postCats, cancellationToken);
        await ImportDownloadFilesAsync(downloadCats, cancellationToken);
        await ImportBannersAsync(cancellationToken);
        await ImportVideosAsync(cancellationToken);

        foreach (var w in _result.Warnings)
            logger.LogWarning(LogEvents.ImportWarning, "Import warning: {Warning}", w);
        logger.LogInformation(LogEvents.ImportCompleted, "Legacy import completed. Counts={Counts} Warnings={WarningCount}",
            string.Join(", ", _result.Counts.Select(c => $"{c.Key}: +{c.Value.Created}/={c.Value.Skipped}")), _result.Warnings.Count);
        return _result;
    }

    // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ categories Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

    private async Task<Dictionary<int, Guid>> ImportCategoriesAsync<T>(ICategoryRepository<T> repository, string file, string section,
        Func<LegacyCategory, Slug, T> create, Func<T, LegacyCategory, Task>? afterCreate, CancellationToken ct) where T : CategoryBase
    {
        var items = Read<List<LegacyCategory>>(file);
        var map = new Dictionary<int, Guid>();
        var created = new List<(T Entity, LegacyCategory Source)>();

        foreach (var c in items)
        {
            var existing = await repository.GetByLegacyIdAsync(c.WpId, ct);
            if (existing is not null)
            {
                map[c.WpId] = existing.Id;
                _result.Count(section, false);
                continue;
            }

            var slug = new Slug(c.Slug);
            if (await repository.ExistsBySlugAsync(slug, null, ct))
            {
                _result.Warnings.Add($"{section}: slug '{c.Slug}' already used by another category Ã¢â‚¬â€ skipped wpId {c.WpId}.");
                _result.Count(section, false);
                continue;
            }

            var entity = create(c, slug);
            await repository.AddAsync(entity, ct);
            if (afterCreate is not null) await afterCreate(entity, c);
            map[c.WpId] = entity.Id;
            created.Add((entity, c));
            _result.Count(section, true);
        }

        // Second pass: parents and descriptions (parents may appear after their children in the export).
        foreach (var (entity, c) in created)
        {
            Guid? parentId = c.ParentWpId is { } p && map.TryGetValue(p, out var pid) ? pid : null;
            entity.UpdateDetails(c.Name, entity.Slug, c.Description, parentId, 0, System);
        }

        await unitOfWork.SaveChangesAsync(ct);
        return map;
    }

    // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ products Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

    private async Task ImportProductsAsync(Dictionary<int, Guid> categoryMap, CancellationToken ct)
    {
        const string section = "Products";
        foreach (var p in Read<List<LegacyProduct>>("products.json"))
        {
            if (await productRepository.GetByLegacyIdAsync(p.WpId, ct) is not null) { _result.Count(section, false); continue; }
            var slug = new Slug(p.Slug);
            if (await productRepository.ExistsBySlugAsync(slug, null, ct))
            {
                _result.Warnings.Add($"{section}: slug '{p.Slug}' already used Ã¢â‚¬â€ skipped wpId {p.WpId}.");
                _result.Count(section, false);
                continue;
            }

            var product = new Product(Guid.NewGuid(), p.Name, slug, System, p.WpId);
            product.UpdateDetails(p.Name, slug, p.ShortDescription, htmlSanitizer.Sanitize(await RewriteHtmlAsync(p.ContentHtml, section, ct)), 0, System);

            var cover = await GetMediaAsync(p.Cover?.Url, p.Cover?.AltText, ct);
            product.SetCover(cover?.Id);

            var imageIds = new List<Guid>();
            foreach (var img in (p.Images ?? []).OrderBy(i => i.SortOrder))
                if (await GetMediaAsync(img.Url, null, ct) is { } m) imageIds.Add(m.Id);
            product.SetImages(imageIds);

            product.SetCategories(MapIds(p.CategoryWpIds, categoryMap, section, p.WpId));
            product.SetSpecs((p.Specs ?? []).OrderBy(s => s.SortOrder).Select(s => (s.Label, s.Value ?? string.Empty)));
            product.SetShowOnHome(p.ShowOnHome, System);
            if (IsPublished(p.Status)) product.Publish(p.PublishedAt, System);

            await productRepository.AddAsync(product, ct);
            await unitOfWork.SaveChangesAsync(ct);
            _result.Count(section, true);
        }
    }

    // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ posts Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

    private async Task ImportPostsAsync(Dictionary<int, Guid> categoryMap, CancellationToken ct)
    {
        const string section = "Posts";
        foreach (var p in Read<List<LegacyPost>>("posts.json"))
        {
            var type = Enum.TryParse<PostType>(p.Type, ignoreCase: true, out var t) ? t : PostType.Other;
            var slug = new Slug(p.Slug);

            if (type.IsLegacyProjectType())
            {
                const string projectSection = "Projects";
                if (await projectRepository.GetByLegacyIdAsync(p.WpId, ct) is not null) { _result.Count(projectSection, false); continue; }
                if (ContentSlugs.ReservedProjectSlugs.Contains(slug.Value)
                    || await projectRepository.IsLegacySlugReservedAsync(slug, ct)
                    || await projectRepository.ExistsBySlugAsync(slug, null, ct))
                {
                    _result.Warnings.Add($"{projectSection}: slug '{p.Slug}' is reserved or already used Ã¢â‚¬â€ skipped wpId {p.WpId}.");
                    _result.Count(projectSection, false);
                    continue;
                }

                var kind = type == PostType.Design ? ProjectKind.Design : ProjectKind.Project;
                var project = new Project(Guid.NewGuid(), p.Title, slug, kind, System, legacyId: p.WpId);
                project.UpdateDetails(p.Title, slug, kind, p.Excerpt, htmlSanitizer.Sanitize(await RewriteHtmlAsync(p.ContentHtml, projectSection, ct)),
                    null, null, p.IsSticky, System);
                project.SetCover((await GetMediaAsync(p.Cover?.Url, p.Cover?.AltText, ct))?.Id);
                project.AddLegacySlug(slug);
                project.SetLegacyCategories(MapIds(p.CategoryWpIds, categoryMap, projectSection, p.WpId));
                if (IsPublished(p.Status)) project.Publish(p.PublishedAt, System);

                await projectRepository.AddAsync(project, ct);
                await unitOfWork.SaveChangesAsync(ct);
                _result.Count(projectSection, true);
                continue;
            }

            if (await postRepository.GetByLegacyIdAsync(p.WpId, ct) is not null) { _result.Count(section, false); continue; }
            if (ContentSlugs.ReservedPostSlugs.Contains(slug.Value)
                || await projectRepository.IsLegacySlugReservedAsync(slug, ct)
                || await postRepository.ExistsBySlugAsync(slug, null, ct))
            {
                _result.Warnings.Add($"{section}: slug '{p.Slug}' is reserved or already used Ã¢â‚¬â€ skipped wpId {p.WpId}.");
                _result.Count(section, false);
                continue;
            }

            var post = new Post(Guid.NewGuid(), p.Title, slug, type, System, legacyId: p.WpId);
            post.UpdateDetails(p.Title, slug, type, p.Excerpt, htmlSanitizer.Sanitize(await RewriteHtmlAsync(p.ContentHtml, section, ct)), p.IsSticky, System);
            post.SetCover((await GetMediaAsync(p.Cover?.Url, p.Cover?.AltText, ct))?.Id);
            post.SetCategories(MapIds(p.CategoryWpIds, categoryMap, section, p.WpId));
            if (IsPublished(p.Status)) post.Publish(p.PublishedAt, System);

            await postRepository.AddAsync(post, ct);
            await unitOfWork.SaveChangesAsync(ct);
            _result.Count(section, true);
        }
    }

    // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ downloads Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

    private async Task ImportDownloadFilesAsync(Dictionary<int, Guid> categoryMap, CancellationToken ct)
    {
        const string section = "Download files";
        foreach (var d in Read<List<LegacyDownloadFile>>("downloadFiles.json"))
        {
            if (await downloadFileRepository.GetByLegacyIdAsync(d.WpId, ct) is not null) { _result.Count(section, false); continue; }
            var slug = new Slug(d.Slug);
            if (await downloadFileRepository.ExistsBySlugAsync(slug, null, ct))
            {
                _result.Warnings.Add($"{section}: slug '{d.Slug}' already used Ã¢â‚¬â€ skipped wpId {d.WpId}.");
                _result.Count(section, false);
                continue;
            }

            var file = new DownloadFile(Guid.NewGuid(), d.Title, slug, System, d.WpId);
            file.UpdateDetails(d.Title, slug, 0, System);
            file.SetCover((await GetMediaAsync(d.Cover?.Url, d.Cover?.AltText, ct))?.Id);

            var type = MediaRules.ToDownloadFileType(d.FileType);
            if (!string.IsNullOrWhiteSpace(d.FileUrl))
            {
                if (IsLegacyUpload(d.FileUrl))
                {
                    var media = await GetMediaAsync(d.FileUrl, null, ct);
                    if (media is null) _result.Warnings.Add($"{section}: file of '{d.Slug}' is missing in the export ({d.FileUrl}) Ã¢â‚¬â€ imported without a file.");
                    file.SetFile(media?.Id, media?.SizeBytes, null, type);
                }
                else file.SetFile(null, null, d.FileUrl, type);
            }
            else file.SetFile(null, null, null, type);

            file.SetCategories(MapIds(d.CategoryWpIds, categoryMap, section, d.WpId));
            if (IsPublished(d.Status)) file.Publish(d.PublishedAt, System);

            await downloadFileRepository.AddAsync(file, ct);
            await unitOfWork.SaveChangesAsync(ct);
            _result.Count(section, true);
        }
    }

    // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ banners & videos Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

    private async Task ImportBannersAsync(CancellationToken ct)
    {
        const string section = "Banners";
        var existing = (await bannerRepository.GetAllAsync(false, ct)).Select(b => b.MediaId).ToHashSet();
        foreach (var b in Read<List<LegacyBanner>>("banners.json").OrderBy(b => b.SortOrder))
        {
            var media = await GetMediaAsync(b.ImageUrl, null, ct);
            if (media is null) { _result.Warnings.Add($"{section}: image missing ({b.ImageUrl})."); continue; }
            if (!existing.Add(media.Id)) { _result.Count(section, false); continue; }
            var banner = new Banner(Guid.NewGuid(), media.Id, b.SortOrder, System);
            await bannerRepository.AddAsync(banner, ct);
            _result.Count(section, true);
        }
        await unitOfWork.SaveChangesAsync(ct);
    }

    private async Task ImportVideosAsync(CancellationToken ct)
    {
        const string section = "Videos";
        var existing = (await videoRepository.GetAllAsync(false, ct)).Select(v => v.VideoMediaId).ToHashSet();
        foreach (var v in Read<List<LegacyVideo>>("videos.json").OrderBy(v => v.SortOrder))
        {
            var media = await GetMediaAsync(v.VideoUrl, null, ct);
            if (media is null) { _result.Warnings.Add($"{section}: video missing ({v.VideoUrl})."); continue; }
            if (!existing.Add(media.Id)) { _result.Count(section, false); continue; }
            await videoRepository.AddAsync(new Video(Guid.NewGuid(), v.Title, media.Id, v.SortOrder, System), ct);
            _result.Count(section, true);
        }
        await unitOfWork.SaveChangesAsync(ct);
    }

    // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ media Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

    /// <summary>
    /// Returns the Media for a legacy upload URL, importing the file on first use. Resized variants
    /// ("-300x200") resolve to the original when it was exported; otherwise the variant itself is used.
    /// </summary>
    private async Task<MediaEntity?> GetMediaAsync(string? url, string? altText, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(url) || !IsLegacyUpload(url)) return null;
        var key = Normalize(url);
        var original = SizeSuffixRegex().Replace(key, string.Empty);

        foreach (var candidate in original == key ? [key] : new[] { original, key })
        {
            if (_mediaCache.TryGetValue(candidate, out var cached))
            {
                if (cached is not null) return cached;
                continue; // already known to be missing
            }
            var media = await ImportFileAsync(candidate, altText, ct);
            _mediaCache[candidate] = media;
            if (media is not null) return media;
        }
        return null;
    }

    private async Task<MediaEntity?> ImportFileAsync(string sourceUrl, string? altText, CancellationToken ct)
    {
        var existing = await mediaRepository.GetBySourceUrlAsync(sourceUrl, ct);
        if (existing is not null) return existing;

        if (!_manifest.TryGetValue(sourceUrl, out var entry) || entry.LocalPath is null || entry.Status == "404") return null;
        var localFile = Path.GetFullPath(Path.Combine(_root, entry.LocalPath));
        if (!localFile.StartsWith(_root, StringComparison.OrdinalIgnoreCase) || !File.Exists(localFile)) return null;

        // Keep the WordPress folder layout: /wp-content/uploads/2025/12/a.webp Ã¢â€ â€™ /uploads/2025/12/a.webp
        var relative = sourceUrl[(sourceUrl.IndexOf(UploadsMarker, StringComparison.OrdinalIgnoreCase) + UploadsMarker.Length)..];
        if (entry.FallbackUrl is not null) relative = Path.GetDirectoryName(relative)!.Replace('\\', '/') + "/" + Path.GetFileName(localFile);
        var stored = await fileStorage.CopyFromAsync(localFile, relative, ct);

        var fileName = Path.GetFileName(localFile);
        var media = new MediaEntity(Guid.NewGuid(), fileName, stored,
            MediaRules.GetMimeType(fileName) ?? "application/octet-stream", new FileInfo(localFile).Length, System, sourceUrl);
        if (!string.IsNullOrWhiteSpace(altText)) media.UpdateAltText(altText, System);
        await mediaRepository.AddAsync(media, ct);
        _result.Count("Media", true);
        return media;
    }

    /// <summary>Points legacy upload URLs in HTML to the new /uploads/ paths and drops srcset/sizes.</summary>
    private async Task<string?> RewriteHtmlAsync(string? html, string section, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(html)) return html;
        html = SrcsetRegex().Replace(html, string.Empty);

        var replacements = new Dictionary<string, string>();
        foreach (Match m in UploadUrlRegex().Matches(html))
        {
            if (replacements.ContainsKey(m.Value)) continue;
            var media = await GetMediaAsync(m.Value, null, ct);
            if (media is null) _result.Warnings.Add($"{section}: content references a file that is not in the export ({m.Value}).");
            else replacements[m.Value] = mediaUrls.ToPublicUrl(media.StoragePath);
        }
        return replacements.Count == 0 ? html : UploadUrlRegex().Replace(html, m => replacements.GetValueOrDefault(m.Value, m.Value));
    }

    // Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ helpers Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

    private T Read<T>(string fileName)
    {
        var path = Path.Combine(_root, "normalized", fileName);
        if (!File.Exists(path)) throw new DomainValidationException(ErrorCodes.Import.FileNotFound, fileName);
        return JsonSerializer.Deserialize<T>(File.ReadAllText(path), Json)
               ?? throw new DomainValidationException(ErrorCodes.Import.FileEmpty, fileName);
    }

    private List<Guid> MapIds(IEnumerable<int>? wpIds, Dictionary<int, Guid> map, string section, int wpId)
    {
        var ids = new List<Guid>();
        foreach (var id in wpIds ?? [])
        {
            if (map.TryGetValue(id, out var g)) ids.Add(g);
            else _result.Warnings.Add($"{section}: wpId {wpId} references unknown category {id}.");
        }
        return ids;
    }

    private static bool IsPublished(string status) => string.Equals(status, "publish", StringComparison.OrdinalIgnoreCase);

    private static bool IsLegacyUpload(string url) => url.Contains(UploadsMarker, StringComparison.OrdinalIgnoreCase);

    /// <summary>Canonical form: https://t-design.vn/wp-content/uploads/Ã¢â‚¬Â¦, without query/fragment.</summary>
    private static string Normalize(string url)
    {
        var u = url.Trim();
        var cut = u.IndexOfAny(['?', '#']);
        if (cut >= 0) u = u[..cut];
        var i = u.IndexOf(UploadsMarker, StringComparison.OrdinalIgnoreCase);
        return i < 0 ? u : "https://t-design.vn" + u[i..];
    }
}
