using MediatR;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.UseCases.Content.Media.Commands.DeleteMedia;
using ProjectCore.Application.UseCases.Content.Media.Commands.UpdateMedia;
using ProjectCore.Application.UseCases.Content.Media.Commands.UploadMedia;
using ProjectCore.Application.UseCases.Content.Media.Queries.GetMedia;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Controllers.Admin;

/// <summary>Media library: images, videos and documents served at /uploads/…</summary>
[Route("api/admin/media")]
public sealed class MediaController(IMediator mediator) : AdminControllerBase(mediator)
{
    /// <summary>HTTP-level ceiling; the effective limit is Storage:MaxUploadSizeMB (checked by the handler).</summary>
    private const long MaxRequestBytes = 512L * 1024 * 1024;

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] GetMediaRequest request, CancellationToken cancellationToken)
    {
        var result = await Mediator.Send(new GetMediaQuery
        {
            Keyword = request.Keyword,
            MimeTypePrefix = request.MimeTypePrefix,
            Page = request.Page,
            PageSize = request.PageSize,
        }, cancellationToken);
        return Ok(ApiResponse<object>.Ok(result));
    }

    /// <summary>multipart/form-data: file + optional altText.</summary>
    [HttpPost]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(MaxRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestBytes)]
    public async Task<IActionResult> Upload([FromForm] UploadMediaRequest request, CancellationToken cancellationToken)
    {
        await using var stream = request.File.OpenReadStream();
        var media = await Mediator.Send(new UploadMediaCommand
        {
            FileName = request.File.FileName,
            Length = request.File.Length,
            Content = stream,
            AltText = request.AltText,
            CreatedBy = CurrentUserId,
        }, cancellationToken);
        return Ok(ApiResponse<object>.Ok(media, SuccessMessages.Media.Uploaded));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateMediaRequest request, CancellationToken cancellationToken)
    {
        await Mediator.Send(new UpdateMediaCommand { Id = id, AltText = request.AltText, UpdatedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Media.Updated));
    }

    /// <summary>Refused while the file is used by any content (error 2303), unless force=true.</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, [FromQuery] bool force, CancellationToken cancellationToken)
    {
        await Mediator.Send(new DeleteMediaCommand { Id = id, Force = force, DeletedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Media.Deleted));
    }
}
