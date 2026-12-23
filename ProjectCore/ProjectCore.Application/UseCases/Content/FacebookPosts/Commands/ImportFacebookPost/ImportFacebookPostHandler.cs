using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Logging;
using ProjectCore.Application.UseCases.Content.Media.Commands.UploadMedia;
using ProjectCore.Application.UseCases.Content.Posts;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Domain.Interfaces.SystemSettingsRepository;
using ProjectCore.Domain.ValueObjects.Content;

namespace ProjectCore.Application.UseCases.Content.FacebookPosts.Commands.ImportFacebookPost;

public sealed class ImportFacebookPostHandler(
    FacebookOptions options,
    IFacebookPostImportRepository importRepository,
    IFacebookGraphClient graphClient,
    IPostRepository postRepository,
    IProjectRepository projectRepository,
    IPostCategoryRepository categoryRepository,
    ISystemSettingsRepository settingsRepository,
    PostWriter postWriter,
    IMediator mediator,
    IUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider,
    ILogger<ImportFacebookPostHandler> logger) : ICommandHandler<ImportFacebookPostCommand>
{
    public async Task<Unit> Handle(ImportFacebookPostCommand command, CancellationToken cancellationToken)
    {
        var import = await importRepository.GetByIdAsync(command.ImportId, cancellationToken);
        if (import is not { Status: FacebookImportStatus.Pending }) return Unit.Value;

        var source = await graphClient.GetPostAsync(import.FacebookPostId, cancellationToken);
        // Download everything before storing anything, so a failed download leaves no orphan media behind.
        var images = await DownloadImagesAsync(import, source.ImageUrls, cancellationToken);
        var media = await StoreImagesAsync(import, images, cancellationToken);

        var title = FacebookPostFormatter.Title(source);
        // Read now, not when the webhook came: queued posts follow the setting of the moment they are created.
        // A post without text keeps its made-up title and stays a draft for an editor to name it.
        var publish = FacebookPostFormatter.HasText(source)
                      && (await settingsRepository.GetAsync(cancellationToken))?.FacebookAutoPublish == true;
        var slug = await FindFreeSlugAsync(title, import.FacebookPostId, cancellationToken);
        var input = new PostInput
        {
            Title = title,
            Slug = slug.Value,
            Type = PostType.News,
            ContentHtml = FacebookPostFormatter.Html(source, media.Select(m => m.Url)),
            CoverMediaId = media.FirstOrDefault()?.Id,
            CategoryIds = await FindNewsCategoryAsync(cancellationToken),
            Publish = publish,
        };

        var post = new Post(Guid.NewGuid(), title, slug, PostType.News, SystemAccount.Id);
        await postWriter.ApplyAsync(post, input, SystemAccount.Id, cancellationToken);
        await postRepository.AddAsync(post, cancellationToken);
        import.Complete(post.Id, dateTimeProvider.UtcNow);
        // One save for both: a post can never exist without its import being marked as completed.
        await unitOfWork.SaveChangesAsync(cancellationToken);

        logger.LogInformation(LogEvents.FacebookPostImported,
            "Facebook post imported. FacebookPostId={FacebookPostId} PostId={PostId} Slug={Slug} Images={Images} Published={Published}",
            import.FacebookPostId, post.Id, slug.Value, media.Count, publish);
        return Unit.Value;
    }

    private async Task<List<FacebookImage>> DownloadImagesAsync(FacebookPostImport import, IReadOnlyList<string> urls, CancellationToken cancellationToken)
    {
        var images = new List<FacebookImage>();
        foreach (var url in urls)
        {
            FacebookImage? image = null;
            try
            {
                image = await graphClient.DownloadImageAsync(url, cancellationToken);
            }
            // HttpClient reports a timeout as OperationCanceledException.
            catch (Exception ex) when (import.IsLastAttempt && ex is (HttpRequestException or OperationCanceledException) && !cancellationToken.IsCancellationRequested)
            {
                // Better a draft without this image than no draft at all.
                logger.LogWarning(LogEvents.FacebookImageSkipped, ex, "Facebook image download failed. FacebookPostId={FacebookPostId}", import.FacebookPostId);
            }

            if (image is not null) images.Add(image);
            else logger.LogWarning(LogEvents.FacebookImageSkipped, "Facebook image skipped. FacebookPostId={FacebookPostId}", import.FacebookPostId);
        }
        return images;
    }

    private async Task<List<MediaDto>> StoreImagesAsync(FacebookPostImport import, List<FacebookImage> images, CancellationToken cancellationToken)
    {
        var media = new List<MediaDto>();
        foreach (var image in images)
        {
            using var content = new MemoryStream(image.Content, writable: false);
            try
            {
                media.Add(await mediator.Send(new UploadMediaCommand
                {
                    FileName = $"facebook-{PostNumber(import.FacebookPostId)}-{media.Count + 1}{image.Extension}",
                    Length = content.Length,
                    Content = content,
                    CreatedBy = SystemAccount.Id,
                }, cancellationToken));
            }
            catch (InvalidMediaException ex)
            {
                logger.LogWarning(LogEvents.FacebookImageSkipped, ex, "Facebook image rejected. FacebookPostId={FacebookPostId}", import.FacebookPostId);
            }
        }
        return media;
    }

    /// <summary>Slug of the title; the Facebook post number is appended when it is taken, or used alone when the title has no usable letters.</summary>
    private async Task<Slug> FindFreeSlugAsync(string title, string facebookPostId, CancellationToken cancellationToken)
    {
        var number = PostNumber(facebookPostId);
        Slug slug;
        try { slug = Slug.FromText(title); }
        catch (DomainValidationException) { return Slug.FromText($"facebook-{number}"); }

        var taken = ContentSlugs.ReservedPostSlugs.Contains(slug.Value)
                    || await projectRepository.IsLegacySlugReservedAsync(slug, cancellationToken)
                    || await postRepository.ExistsBySlugAsync(slug, cancellationToken: cancellationToken);
        if (!taken) return slug;

        var prefixLength = Math.Min(slug.Value.Length, Slug.MaxLength - number.Length - 1);
        return Slug.FromText($"{slug.Value[..prefixLength]}-{number}");
    }

    private async Task<IReadOnlyList<Guid>> FindNewsCategoryAsync(CancellationToken cancellationToken)
    {
        var category = await categoryRepository.GetBySlugAsync(new Slug(options.EffectiveNewsCategorySlug), cancellationToken);
        if (category is not null) return [category.Id];

        logger.LogWarning(LogEvents.FacebookCategoryMissing,
            "News category not found, the Facebook post is imported without category. Slug={Slug}", options.EffectiveNewsCategorySlug);
        return [];
    }

    /// <summary>"{pageId}_{postId}" → "{postId}".</summary>
    private static string PostNumber(string facebookPostId) => facebookPostId[(facebookPostId.LastIndexOf('_') + 1)..];
}
