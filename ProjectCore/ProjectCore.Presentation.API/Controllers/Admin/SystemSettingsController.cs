using MediatR;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.UseCases.SystemSettings.Commands.UpdateSystemSettings;
using ProjectCore.Application.UseCases.SystemSettings.Queries.GetSystemSettings;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Controllers.Admin;

/// <summary>System-wide settings (one record), e.g. whether news created from Facebook is published right away.</summary>
[Route("api/admin/system-settings")]
public sealed class SystemSettingsController(IMediator mediator) : AdminControllerBase(mediator)
{
    [HttpGet]
    public async Task<IActionResult> Get(CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetSystemSettingsQuery(), cancellationToken)));

    [HttpPut]
    public async Task<IActionResult> Update([FromBody] UpdateSystemSettingsRequest request, CancellationToken cancellationToken)
    {
        await Mediator.Send(new UpdateSystemSettingsCommand
        {
            FacebookAutoPublish = request.FacebookAutoPublish!.Value,
            UpdatedBy = CurrentUserId,
        }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.SystemSettings.Updated));
    }
}
