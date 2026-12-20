using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.UseCases.Content.FacebookPosts.Commands.ReceiveFacebookWebhook;
using ProjectCore.Application.UseCases.Content.FacebookPosts.Queries.VerifyFacebookWebhook;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Controllers.Public;

/// <summary>Callback URL of the Facebook app (Page webhooks, "feed" field). Calls are authenticated by their signature.</summary>
[ApiController]
[AllowAnonymous]
[Route("api/webhooks/facebook")]
public sealed class FacebookWebhookController(IMediator mediator) : ControllerBase
{
    /// <summary>Subscription handshake: Facebook expects the bare challenge, not the usual response envelope.</summary>
    [HttpGet]
    public async Task<IActionResult> Verify(
        [FromQuery(Name = "hub.mode")] string? mode,
        [FromQuery(Name = "hub.verify_token")] string? verifyToken,
        [FromQuery(Name = "hub.challenge")] string? challenge,
        CancellationToken cancellationToken)
        => Content(await mediator.Send(new VerifyFacebookWebhookQuery
        {
            Mode = mode, VerifyToken = verifyToken, Challenge = challenge,
        }, cancellationToken), "text/plain");

    /// <summary>Queues new fanpage posts and answers at once; drafts are created in the background.</summary>
    [HttpPost]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<IActionResult> Receive(CancellationToken cancellationToken)
    {
        using var body = new MemoryStream();
        await Request.Body.CopyToAsync(body, cancellationToken);
        var queued = await mediator.Send(new ReceiveFacebookWebhookCommand
        {
            Body = body.ToArray(),
            Signature = Request.Headers["X-Hub-Signature-256"],
        }, cancellationToken);
        return Ok(ApiResponse<object>.Ok(new { queued }));
    }
}
