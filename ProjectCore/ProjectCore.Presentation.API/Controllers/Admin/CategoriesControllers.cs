using MediatR;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.UseCases.Content.Categories.Commands.CreateCategory;
using ProjectCore.Application.UseCases.Content.Categories.Commands.DeleteCategory;
using ProjectCore.Application.UseCases.Content.Categories.Commands.UpdateCategory;
using ProjectCore.Application.UseCases.Content.Categories.Queries.GetCategories;
using ProjectCore.Application.UseCases.Content.Categories.Queries.GetCategoryById;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Controllers.Admin;

/// <summary>CRUD shared by the three category controllers; each derived controller has its own permissions.</summary>
public abstract class CategoriesControllerBase(IMediator mediator, CategoryKind kind) : AdminControllerBase(mediator)
{
    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetCategoriesQuery { Kind = kind }, cancellationToken)));

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetCategoryByIdQuery { Kind = kind, Id = id }, cancellationToken)));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] SaveCategoryRequest request, CancellationToken cancellationToken)
    {
        var id = await Mediator.Send(new CreateCategoryCommand
        {
            Kind = kind,
            Name = request.Name,
            NameEn = request.NameEn,
            Slug = request.Slug,
            Description = request.Description,
            DescriptionEn = request.DescriptionEn,
            ParentId = request.ParentId,
            SortOrder = request.SortOrder,
            ImageMediaId = request.ImageMediaId,
            CreatedBy = CurrentUserId,
        }, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id }, ApiResponse<object>.Ok(new { id }, SuccessMessages.Category.Created));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] SaveCategoryRequest request, CancellationToken cancellationToken)
    {
        await Mediator.Send(new UpdateCategoryCommand
        {
            Kind = kind,
            Id = id,
            Name = request.Name,
            NameEn = request.NameEn,
            Slug = request.Slug,
            Description = request.Description,
            DescriptionEn = request.DescriptionEn,
            ParentId = request.ParentId,
            SortOrder = request.SortOrder,
            ImageMediaId = request.ImageMediaId,
            UpdatedBy = CurrentUserId,
        }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Category.Updated));
    }

    /// <summary>Only empty categories (no items, no sub-categories) can be deleted.</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await Mediator.Send(new DeleteCategoryCommand { Kind = kind, Id = id, DeletedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Category.Deleted));
    }
}

[Route("api/admin/product-categories")]
public sealed class ProductCategoriesController(IMediator mediator) : CategoriesControllerBase(mediator, CategoryKind.Product);

[Route("api/admin/post-categories")]
public sealed class PostCategoriesController(IMediator mediator) : CategoriesControllerBase(mediator, CategoryKind.Post);

[Route("api/admin/download-categories")]
public sealed class DownloadCategoriesController(IMediator mediator) : CategoriesControllerBase(mediator, CategoryKind.Download);
