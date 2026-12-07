using MediatR;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.UseCases.Content.ContactMessages.Commands.UpdateContactMessageStatus;
using ProjectCore.Application.UseCases.Content.ContactMessages.Queries.GetContactMessageById;
using ProjectCore.Application.UseCases.Content.ContactMessages.Queries.GetContactMessages;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Controllers.Admin;

/// <summary>Messages sent from the contact form (phase 1: stored only, no e-mail).</summary>
[Route("api/admin/contact-messages")]
public sealed class ContactMessagesController(IMediator mediator) : AdminControllerBase(mediator)
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] GetContactMessagesRequest request, CancellationToken cancellationToken)
    {
        var result = await Mediator.Send(new GetContactMessagesQuery
        {
            Keyword = request.Keyword,
            MessageStatus = request.MessageStatus,
            Page = request.Page,
            PageSize = request.PageSize,
        }, cancellationToken);
        return Ok(ApiResponse<object>.Ok(result));
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetContactMessageByIdQuery { Id = id }, cancellationToken)));

    /// <summary>New → Read → Handled.</summary>
    [HttpPatch("{id:guid}/status")]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] UpdateContactMessageStatusRequest request, CancellationToken cancellationToken)
    {
        await Mediator.Send(new UpdateContactMessageStatusCommand
        {
            Id = id,
            MessageStatus = request.MessageStatus,
            UpdatedBy = CurrentUserId,
        }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Contact.StatusUpdated));
    }
}
