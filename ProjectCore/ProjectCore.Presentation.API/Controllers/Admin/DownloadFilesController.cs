using MediatR;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.UseCases.Content.Downloads;
using ProjectCore.Application.UseCases.Content.Downloads.Commands.CreateDownloadFile;
using ProjectCore.Application.UseCases.Content.Downloads.Commands.DeleteDownloadFile;
using ProjectCore.Application.UseCases.Content.Downloads.Commands.UpdateDownloadFile;
using ProjectCore.Application.UseCases.Content.Downloads.Queries.GetDownloadFileById;
using ProjectCore.Application.UseCases.Content.Downloads.Queries.GetDownloadFiles;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Controllers.Admin;

[Route("api/admin/download-files")]
public sealed class DownloadFilesController(IMediator mediator) : AdminControllerBase(mediator)
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] GetContentListRequest request, CancellationToken cancellationToken)
    {
        var result = await Mediator.Send(new GetDownloadFilesQuery
        {
            Keyword = request.Keyword,
            CategoryId = request.CategoryId,
            PublishStatus = request.PublishStatus,
            SortBy = request.SortBy,
            SortDescending = request.SortDescending,
            Page = request.Page,
            PageSize = request.PageSize,
        }, cancellationToken);
        return Ok(ApiResponse<object>.Ok(result));
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetDownloadFileByIdQuery { Id = id }, cancellationToken)));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] DownloadFileInput request, CancellationToken cancellationToken)
    {
        var id = await Mediator.Send(new CreateDownloadFileCommand { Input = request, CreatedBy = CurrentUserId }, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id }, ApiResponse<object>.Ok(new { id }, "Download file created successfully"));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] DownloadFileInput request, CancellationToken cancellationToken)
    {
        await Mediator.Send(new UpdateDownloadFileCommand { Id = id, Input = request, UpdatedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok("Download file updated successfully"));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await Mediator.Send(new DeleteDownloadFileCommand { Id = id, DeletedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok("Download file deleted successfully"));
    }
}
