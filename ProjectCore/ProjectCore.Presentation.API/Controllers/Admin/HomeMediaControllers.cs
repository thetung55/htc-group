using MediatR;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.UseCases.Content.HomeMedia.Commands.DeleteBanner;
using ProjectCore.Application.UseCases.Content.HomeMedia.Commands.DeleteVideo;
using ProjectCore.Application.UseCases.Content.HomeMedia.Commands.SaveBanner;
using ProjectCore.Application.UseCases.Content.HomeMedia.Commands.SaveVideo;
using ProjectCore.Application.UseCases.Content.HomeMedia.Queries.GetBanners;
using ProjectCore.Application.UseCases.Content.HomeMedia.Queries.GetVideos;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Controllers.Admin;

/// <summary>Home-page hero banners.</summary>
[Route("api/admin/banners")]
public sealed class BannersController(IMediator mediator) : AdminControllerBase(mediator)
{
    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetBannersQuery { ActiveOnly = false }, cancellationToken)));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] SaveBannerRequest request, CancellationToken cancellationToken)
    {
        var id = await Mediator.Send(ToCommand(null, request), cancellationToken);
        return Ok(ApiResponse<object>.Ok(new { id }, SuccessMessages.Banner.Created));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] SaveBannerRequest request, CancellationToken cancellationToken)
    {
        await Mediator.Send(ToCommand(id, request), cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Banner.Updated));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await Mediator.Send(new DeleteBannerCommand { Id = id, DeletedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Banner.Deleted));
    }

    private SaveBannerCommand ToCommand(Guid? id, SaveBannerRequest r) => new()
    {
        Id = id,
        MediaId = r.MediaId,
        Title = r.Title,
        TitleEn = r.TitleEn,
        LinkUrl = r.LinkUrl,
        SortOrder = r.SortOrder,
        IsActive = r.IsActive,
        UserId = CurrentUserId,
    };
}

/// <summary>Home-page video library.</summary>
[Route("api/admin/videos")]
public sealed class VideosController(IMediator mediator) : AdminControllerBase(mediator)
{
    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetVideosQuery { ActiveOnly = false }, cancellationToken)));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] SaveVideoRequest request, CancellationToken cancellationToken)
    {
        var id = await Mediator.Send(ToCommand(null, request), cancellationToken);
        return Ok(ApiResponse<object>.Ok(new { id }, SuccessMessages.Video.Created));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] SaveVideoRequest request, CancellationToken cancellationToken)
    {
        await Mediator.Send(ToCommand(id, request), cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Video.Updated));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await Mediator.Send(new DeleteVideoCommand { Id = id, DeletedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Video.Deleted));
    }

    private SaveVideoCommand ToCommand(Guid? id, SaveVideoRequest r) => new()
    {
        Id = id,
        Title = r.Title,
        TitleEn = r.TitleEn,
        VideoMediaId = r.VideoMediaId,
        ExternalUrl = r.ExternalUrl,
        ThumbnailMediaId = r.ThumbnailMediaId,
        SortOrder = r.SortOrder,
        IsActive = r.IsActive,
        UserId = CurrentUserId,
    };
}
