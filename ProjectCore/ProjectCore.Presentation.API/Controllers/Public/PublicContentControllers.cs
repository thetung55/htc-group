using System.ComponentModel.DataAnnotations;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.UseCases.Content.Categories.Queries.GetCategories;
using ProjectCore.Application.UseCases.Content.ContactMessages.Commands.SubmitContactMessage;
using ProjectCore.Application.UseCases.Content.Downloads.Commands.RegisterDownload;
using ProjectCore.Application.UseCases.Content.Downloads.Queries.GetPublicDownloadFiles;
using ProjectCore.Application.UseCases.Content.HomeContent;
using ProjectCore.Application.UseCases.Content.HomeMedia.Queries.GetBanners;
using ProjectCore.Application.UseCases.Content.HomeMedia.Queries.GetVideos;
using ProjectCore.Application.UseCases.Content.Posts.Commands.RegisterPostView;
using ProjectCore.Application.UseCases.Content.Posts.Queries.GetPublicPostBySlug;
using ProjectCore.Application.UseCases.Content.Posts.Queries.GetPublicPosts;
using ProjectCore.Application.UseCases.Content.Projects.Commands.RegisterProjectView;
using ProjectCore.Application.UseCases.Content.Projects.Queries.GetProjectLegacySlugRedirect;
using ProjectCore.Application.UseCases.Content.Projects.Queries.GetPublicProjectBySlug;
using ProjectCore.Application.UseCases.Content.Projects.Queries.GetPublicProjectFilters;
using ProjectCore.Application.UseCases.Content.Projects.Queries.GetPublicProjects;
using ProjectCore.Application.UseCases.Content.Search.Queries.SearchContent;
using ProjectCore.Domain.Enums;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;
using ProjectCore.Presentation.API.Security;

namespace ProjectCore.Presentation.API.Controllers.Public;

// Public website API (no login). Only published content is returned.

[ApiController]
[AllowAnonymous]
[Route("api/public")]
public sealed class PublicCategoriesController(IMediator mediator) : ControllerBase
{
    [HttpGet("post-categories")]
    public Task<IActionResult> GetPostCategories([FromQuery] string? locale, CancellationToken cancellationToken) => List(CategoryKind.Post, locale, cancellationToken);

    [HttpGet("download-categories")]
    public Task<IActionResult> GetDownloadCategories([FromQuery] string? locale, CancellationToken cancellationToken) => List(CategoryKind.Download, locale, cancellationToken);

    private async Task<IActionResult> List(CategoryKind kind, string? locale, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await mediator.Send(new GetCategoriesQuery { Kind = kind, Locale = locale }, cancellationToken)));
}

[ApiController]
[AllowAnonymous]
[Route("api/public/posts")]
public sealed class PublicPostsController(IMediator mediator, IClientFingerprint clientFingerprint) : ControllerBase
{
    /// <summary>Posts by type (Project, Design, News, Policy) and/or category slug, newest first, 12 per page.</summary>
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] PostType? type, [FromQuery] string? category, [FromQuery] string? keyword,
        [FromQuery, Range(1, int.MaxValue)] int page = 1, [FromQuery, Range(1, 100)] int pageSize = 12,
        [FromQuery] string? locale = null,
        CancellationToken cancellationToken = default)
        => Ok(ApiResponse<object>.Ok(await mediator.Send(new GetPublicPostsQuery
        {
            Type = type, CategorySlug = category, Keyword = keyword, Page = page, PageSize = pageSize, Locale = locale,
        }, cancellationToken)));

    /// <summary>Post detail with previous/next post.</summary>
    [HttpGet("{slug}")]
    public async Task<IActionResult> GetBySlug(string slug, [FromQuery] string? locale, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await mediator.Send(new GetPublicPostBySlugQuery { Slug = slug, Locale = locale }, cancellationToken)));

    /// <summary>Count a view (once per visitor per 30 minutes); returns the view count.</summary>
    [HttpPost("{slug}/views")]
    [EnableRateLimiting(RateLimitPolicies.Counter)]
    public async Task<IActionResult> RegisterView(string slug, CancellationToken cancellationToken)
    {
        var count = await mediator.Send(new RegisterPostViewCommand
        {
            Slug = slug,
            ClientKey = clientFingerprint.Key(HttpContext),
        }, cancellationToken);
        return Ok(ApiResponse<object>.Ok(new { viewCount = count }));
    }
}

[ApiController]
[AllowAnonymous]
[Route("api/public/projects")]
public sealed class PublicProjectsController(IMediator mediator, IClientFingerprint clientFingerprint) : ControllerBase
{
    /// <summary>Published projects, newest first, filtered by optional kind, type slug and area range ID.</summary>
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] ProjectKind? kind, [FromQuery] string? type, [FromQuery] Guid? range,
        [FromQuery] string? keyword,
        [FromQuery, Range(1, int.MaxValue)] int page = 1, [FromQuery, Range(1, 100)] int pageSize = 12,
        [FromQuery] string? locale = null,
        CancellationToken cancellationToken = default)
        => Ok(ApiResponse<object>.Ok(await mediator.Send(new GetPublicProjectsQuery
        {
            Kind = kind,
            TypeSlug = type,
            AreaRangeId = range,
            Keyword = keyword,
            Page = page,
            PageSize = pageSize,
            Locale = locale,
        }, cancellationToken)));

    /// <summary>Active project types and their active area ranges for public filtering.</summary>
    [HttpGet("filters")]
    public async Task<IActionResult> GetFilters([FromQuery] string? locale, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await mediator.Send(new GetPublicProjectFiltersQuery { Locale = locale }, cancellationToken)));

    /// <summary>Resolves a legacy root-level "/{slug}/" to the current published project slug for 308 redirect.</summary>
    [HttpGet("legacy-slug/{slug}")]
    public async Task<IActionResult> GetLegacyRedirect(string slug, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await mediator.Send(new GetProjectLegacySlugRedirectQuery { Slug = slug }, cancellationToken)));

    /// <summary>Published project detail with previous/next project.</summary>
    [HttpGet("{slug}")]
    public async Task<IActionResult> GetBySlug(string slug, [FromQuery] string? locale, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await mediator.Send(new GetPublicProjectBySlugQuery { Slug = slug, Locale = locale }, cancellationToken)));

    /// <summary>Count a project view (once per visitor per 30 minutes); returns the view count.</summary>
    [HttpPost("{slug}/views")]
    [EnableRateLimiting(RateLimitPolicies.Counter)]
    public async Task<IActionResult> RegisterView(string slug, CancellationToken cancellationToken)
    {
        var count = await mediator.Send(new RegisterProjectViewCommand
        {
            Slug = slug,
            ClientKey = clientFingerprint.Key(HttpContext),
        }, cancellationToken);
        return Ok(ApiResponse<object>.Ok(new { viewCount = count }));
    }
}

[ApiController]
[AllowAnonymous]
[Route("api/public/downloads")]
public sealed class PublicDownloadsController(IMediator mediator, IClientFingerprint clientFingerprint) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? category,
        [FromQuery, Range(1, int.MaxValue)] int page = 1, [FromQuery, Range(1, 100)] int pageSize = 50,
        [FromQuery] string? locale = null,
        CancellationToken cancellationToken = default)
        => Ok(ApiResponse<object>.Ok(await mediator.Send(new GetPublicDownloadFilesQuery
        {
            CategorySlug = category, Page = page, PageSize = pageSize, Locale = locale,
        }, cancellationToken)));

    /// <summary>"Tải xuống": counts the download and returns the file URL.</summary>
    [HttpPost("{id:guid}/download")]
    [EnableRateLimiting(RateLimitPolicies.Counter)]
    public async Task<IActionResult> Download(Guid id, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await mediator.Send(new RegisterDownloadCommand
        {
            Id = id,
            ClientKey = clientFingerprint.Key(HttpContext),
        }, cancellationToken)));
}

[ApiController]
[AllowAnonymous]
[Route("api/public")]
public sealed class PublicHomeController(IMediator mediator) : ControllerBase
{
    [HttpGet("banners")]
    public async Task<IActionResult> GetBanners([FromQuery] string? locale, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await mediator.Send(new GetBannersQuery { ActiveOnly = true, Locale = locale }, cancellationToken)));

    [HttpGet("videos")]
    public async Task<IActionResult> GetVideos([FromQuery] string? locale, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await mediator.Send(new GetVideosQuery { ActiveOnly = true, Locale = locale }, cancellationToken)));

    [HttpGet("home-content")]
    public async Task<IActionResult> GetHomeContent([FromQuery] string? locale, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await mediator.Send(new GetHomeContentQuery { Locale = locale }, cancellationToken)));

    [HttpGet("site-appearance")]
    public async Task<IActionResult> GetSiteAppearance(CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await mediator.Send(new GetSiteAppearanceQuery(), cancellationToken)));

    /// <summary>Search published public content, 10 per page.</summary>
    [HttpGet("search")]
    public async Task<IActionResult> Search([FromQuery, StringLength(200)] string? q,
        [FromQuery, Range(1, 100)] int page = 1, [FromQuery, Range(1, 50)] int pageSize = 10,
        [FromQuery] string? locale = null,
        CancellationToken cancellationToken = default)
        => Ok(ApiResponse<object>.Ok(await mediator.Send(new SearchContentQuery
        {
            Keyword = q ?? string.Empty, Page = page, PageSize = pageSize, Locale = locale,
        }, cancellationToken)));
}

[ApiController]
[AllowAnonymous]
[Route("api/public/contact-messages")]
public sealed class PublicContactMessagesController(IMediator mediator, IClientFingerprint clientFingerprint) : ControllerBase
{
    /// <summary>Contact form. Limited to a few messages per visitor IP (429 when exceeded).</summary>
    [HttpPost]
    [EnableRateLimiting(RateLimitPolicies.ContactForm)]
    public async Task<IActionResult> Submit([FromBody] SubmitContactMessageRequest request, CancellationToken cancellationToken)
    {
        var id = await mediator.Send(new SubmitContactMessageCommand
        {
            FullName = request.FullName,
            Email = request.Email,
            Phone = request.Phone,
            Company = request.Company,
            Message = request.Message,
            SourcePage = request.SourcePage,
            IpHash = clientFingerprint.IpHash(HttpContext),
            UserAgent = Request.Headers.UserAgent.ToString(),
        }, cancellationToken);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<object>.Ok(new { id }, SuccessMessages.Contact.Submitted));
    }
}
