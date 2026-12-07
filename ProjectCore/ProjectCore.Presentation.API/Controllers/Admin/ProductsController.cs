using MediatR;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.UseCases.Content.Products;
using ProjectCore.Application.UseCases.Content.Products.Commands.CreateProduct;
using ProjectCore.Application.UseCases.Content.Products.Commands.DeleteProduct;
using ProjectCore.Application.UseCases.Content.Products.Commands.SetProductShowOnHome;
using ProjectCore.Application.UseCases.Content.Products.Commands.UpdateProduct;
using ProjectCore.Application.UseCases.Content.Products.Queries.GetProductById;
using ProjectCore.Application.UseCases.Content.Products.Queries.GetProducts;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Controllers.Admin;

[Route("api/admin/products")]
public sealed class ProductsController(IMediator mediator) : AdminControllerBase(mediator)
{
    /// <summary>Product list, drafts included.</summary>
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] GetProductsRequest request, CancellationToken cancellationToken)
    {
        var result = await Mediator.Send(new GetProductsQuery
        {
            Keyword = request.Keyword,
            CategoryId = request.CategoryId,
            PublishStatus = request.PublishStatus,
            ShowOnHome = request.ShowOnHome,
            SortBy = request.SortBy,
            SortDescending = request.SortDescending,
            Page = request.Page,
            PageSize = request.PageSize,
        }, cancellationToken);
        return Ok(ApiResponse<object>.Ok(result));
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetProductByIdQuery { Id = id }, cancellationToken)));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] ProductInput request, CancellationToken cancellationToken)
    {
        var id = await Mediator.Send(new CreateProductCommand { Input = request, CreatedBy = CurrentUserId }, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id }, ApiResponse<object>.Ok(new { id }, SuccessMessages.Product.Created));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] ProductInput request, CancellationToken cancellationToken)
    {
        await Mediator.Send(new UpdateProductCommand { Id = id, Input = request, UpdatedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Product.Updated));
    }

    /// <summary>Toggle "Hiển thị trên trang chủ".</summary>
    [HttpPatch("{id:guid}/show-on-home")]
    public async Task<IActionResult> SetShowOnHome(Guid id, [FromBody] SetShowOnHomeRequest request, CancellationToken cancellationToken)
    {
        await Mediator.Send(new SetProductShowOnHomeCommand { Id = id, ShowOnHome = request.ShowOnHome, UpdatedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Product.ShowOnHomeUpdated));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await Mediator.Send(new DeleteProductCommand { Id = id, DeletedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Product.Deleted));
    }
}
