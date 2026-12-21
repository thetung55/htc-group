using MediatR;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.UseCases.Content.Posts;
using ProjectCore.Application.UseCases.Content.Posts.Commands.CreatePost;
using ProjectCore.Application.UseCases.Content.Posts.Commands.DeletePost;
using ProjectCore.Application.UseCases.Content.Posts.Commands.UpdatePost;
using ProjectCore.Application.UseCases.Content.Posts.Queries.GetPostById;
using ProjectCore.Application.UseCases.Content.Posts.Queries.GetPosts;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Controllers.Admin;

/// <summary>Projects, design projects, news and policy pages.</summary>
[Route("api/admin/posts")]
public sealed class PostsController(IMediator mediator) : AdminControllerBase(mediator)
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] GetPostsRequest request, CancellationToken cancellationToken)
    {
        var result = await Mediator.Send(new GetPostsQuery
        {
            Keyword = request.Keyword,
            Type = request.Type,
            CategoryId = request.CategoryId,
            PublishStatus = request.PublishStatus,
            Title = request.Title,
            ViewsFrom = request.ViewsFrom,
            ViewsTo = request.ViewsTo,
            PublishedFrom = request.PublishedFrom,
            PublishedTo = request.PublishedTo,
            SortBy = request.SortBy,
            SortDescending = request.SortDescending,
            Page = request.Page,
            PageSize = request.PageSize,
        }, cancellationToken);
        return Ok(ApiResponse<object>.Ok(result));
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetPostByIdQuery { Id = id }, cancellationToken)));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] PostInput request, CancellationToken cancellationToken)
    {
        var id = await Mediator.Send(new CreatePostCommand { Input = request, CreatedBy = CurrentUserId }, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id }, ApiResponse<object>.Ok(new { id }, SuccessMessages.Post.Created));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] PostInput request, CancellationToken cancellationToken)
    {
        await Mediator.Send(new UpdatePostCommand { Id = id, Input = request, UpdatedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Post.Updated));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await Mediator.Send(new DeletePostCommand { Id = id, DeletedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Post.Deleted));
    }
}
