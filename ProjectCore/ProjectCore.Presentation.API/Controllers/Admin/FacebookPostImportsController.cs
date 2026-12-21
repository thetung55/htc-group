using MediatR;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.UseCases.Content.FacebookPosts.Commands.RetryFacebookPostImport;
using ProjectCore.Application.UseCases.Content.FacebookPosts.Queries.GetFacebookPostImports;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Controllers.Admin;

/// <summary>Fanpage posts received by webhook and the state of their draft news posts.</summary>
[Route("api/admin/facebook-post-imports")]
public sealed class FacebookPostImportsController(IMediator mediator) : AdminControllerBase(mediator)
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] GetFacebookPostImportsRequest request, CancellationToken cancellationToken)
    {
        var result = await Mediator.Send(new GetFacebookPostImportsQuery
        {
            ImportStatus = request.ImportStatus,
            OnlyErrors = request.OnlyErrors,
            Keyword = request.Keyword,
            PostTitle = request.PostTitle,
            ReceivedFrom = request.ReceivedFrom,
            ReceivedTo = request.ReceivedTo,
            NextAttemptFrom = request.NextAttemptFrom,
            NextAttemptTo = request.NextAttemptTo,
            SortBy = request.SortBy,
            SortDescending = request.SortDescending,
            Page = request.Page,
            PageSize = request.PageSize,
        }, cancellationToken);
        return Ok(ApiResponse<object>.Ok(result));
    }

    [HttpPost("{id:guid}/retry")]
    public async Task<IActionResult> Retry(Guid id, CancellationToken cancellationToken)
    {
        await Mediator.Send(new RetryFacebookPostImportCommand { Id = id }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Facebook.RetryQueued));
    }
}
