using MediatR;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.UseCases.Content.HomeContent;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Controllers.Admin;

[Route("api/admin/partners")]
public sealed class PartnersController(IMediator mediator) : AdminControllerBase(mediator)
{
    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetPartnersQuery { ActiveOnly = false }, cancellationToken)));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] SavePartnerRequest request, CancellationToken cancellationToken)
    {
        var id = await Mediator.Send(ToCommand(null, request), cancellationToken);
        return Ok(ApiResponse<object>.Ok(new { id }, SuccessMessages.Partner.Created));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] SavePartnerRequest request, CancellationToken cancellationToken)
    {
        await Mediator.Send(ToCommand(id, request), cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Partner.Updated));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await Mediator.Send(new DeletePartnerCommand { Id = id, DeletedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Partner.Deleted));
    }

    private SavePartnerCommand ToCommand(Guid? id, SavePartnerRequest r) => new()
    {
        Id = id,
        Name = r.Name,
        LogoMediaId = r.LogoMediaId,
        WebsiteUrl = r.WebsiteUrl,
        SortOrder = r.SortOrder,
        IsActive = r.IsActive,
        UserId = CurrentUserId,
    };
}

[Route("api/admin/testimonials")]
public sealed class TestimonialsController(IMediator mediator) : AdminControllerBase(mediator)
{
    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetTestimonialsQuery { ActiveOnly = false }, cancellationToken)));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] SaveTestimonialRequest request, CancellationToken cancellationToken)
    {
        var id = await Mediator.Send(ToCommand(null, request), cancellationToken);
        return Ok(ApiResponse<object>.Ok(new { id }, SuccessMessages.Testimonial.Created));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] SaveTestimonialRequest request, CancellationToken cancellationToken)
    {
        await Mediator.Send(ToCommand(id, request), cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Testimonial.Updated));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await Mediator.Send(new DeleteTestimonialCommand { Id = id, DeletedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Testimonial.Deleted));
    }

    private SaveTestimonialCommand ToCommand(Guid? id, SaveTestimonialRequest r) => new()
    {
        Id = id,
        AuthorName = r.AuthorName,
        RoleOrCompany = r.RoleOrCompany,
        RoleOrCompanyEn = r.RoleOrCompanyEn,
        AvatarMediaId = r.AvatarMediaId,
        Quote = r.Quote,
        QuoteEn = r.QuoteEn,
        SortOrder = r.SortOrder,
        IsActive = r.IsActive,
        UserId = CurrentUserId,
    };
}

[Route("api/admin/site-appearance")]
public sealed class SiteAppearanceController(IMediator mediator) : AdminControllerBase(mediator)
{
    [HttpGet]
    public async Task<IActionResult> Get(CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetSiteAppearanceQuery(), cancellationToken)));

    [HttpPut]
    public async Task<IActionResult> Update([FromBody] UpdateSiteAppearanceRequest request, CancellationToken cancellationToken)
    {
        await Mediator.Send(new UpdateSiteAppearanceCommand
        {
            LightLogoMediaId = request.LightLogoMediaId,
            DarkLogoMediaId = request.DarkLogoMediaId,
            FontFamily = request.FontFamily,
            LightPrimaryColor = request.LightPrimaryColor,
            LightBackgroundColor = request.LightBackgroundColor,
            LightTextColor = request.LightTextColor,
            DarkPrimaryColor = request.DarkPrimaryColor,
            DarkBackgroundColor = request.DarkBackgroundColor,
            DarkTextColor = request.DarkTextColor,
            UpdatedBy = CurrentUserId,
        }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.SiteAppearance.Updated));
    }
}
