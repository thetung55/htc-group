using MediatR;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application.UseCases.Content.ProjectAreaRanges.Commands.ManageProjectAreaRanges;
using ProjectCore.Application.UseCases.Content.ProjectAreaRanges.Queries.GetProjectAreaRanges;
using ProjectCore.Application.UseCases.Content.Projects;
using ProjectCore.Application.UseCases.Content.Projects.Commands.CreateProject;
using ProjectCore.Application.UseCases.Content.Projects.Commands.DeleteProject;
using ProjectCore.Application.UseCases.Content.Projects.Commands.UpdateProject;
using ProjectCore.Application.UseCases.Content.Projects.Queries.GetProjectById;
using ProjectCore.Application.UseCases.Content.Projects.Queries.GetProjects;
using ProjectCore.Application.UseCases.Content.ProjectTypes.Commands.CreateProjectType;
using ProjectCore.Application.UseCases.Content.ProjectTypes.Commands.DeleteProjectType;
using ProjectCore.Application.UseCases.Content.ProjectTypes.Commands.UpdateProjectType;
using ProjectCore.Application.UseCases.Content.ProjectTypes.Queries.GetProjectTypeById;
using ProjectCore.Application.UseCases.Content.ProjectTypes.Queries.GetProjectTypes;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;

namespace ProjectCore.Presentation.API.Controllers.Admin;

[Route("api/admin/projects")]
public sealed class ProjectsController(IMediator mediator) : AdminControllerBase(mediator)
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] GetProjectsRequest request, CancellationToken cancellationToken)
    {
        var result = await Mediator.Send(new GetProjectsQuery
        {
            Keyword = request.Keyword,
            Kind = request.Kind,
            ProjectTypeId = request.ProjectTypeId,
            PublishStatus = request.PublishStatus,
            Title = request.Title,
            AreaFrom = request.AreaFrom,
            AreaTo = request.AreaTo,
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
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetProjectByIdQuery { Id = id }, cancellationToken)));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] ProjectInput request, CancellationToken cancellationToken)
    {
        var id = await Mediator.Send(new CreateProjectCommand { Input = request, CreatedBy = CurrentUserId }, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id }, ApiResponse<object>.Ok(new { id }, SuccessMessages.Project.Created));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] ProjectInput request, CancellationToken cancellationToken)
    {
        await Mediator.Send(new UpdateProjectCommand { Id = id, Input = request, UpdatedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Project.Updated));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await Mediator.Send(new DeleteProjectCommand { Id = id, DeletedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.Project.Deleted));
    }
}

[Route("api/admin/project-types")]
public sealed class ProjectTypesController(IMediator mediator) : AdminControllerBase(mediator)
{
    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetProjectTypesQuery(), cancellationToken)));

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetProjectTypeByIdQuery { Id = id }, cancellationToken)));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] SaveProjectTypeRequest request, CancellationToken cancellationToken)
    {
        var id = await Mediator.Send(new CreateProjectTypeCommand
        {
            Name = request.Name,
            NameEn = request.NameEn,
            Slug = request.Slug,
            SortOrder = request.SortOrder,
            IsActive = request.IsActive,
            CreatedBy = CurrentUserId,
        }, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id }, ApiResponse<object>.Ok(new { id }, SuccessMessages.ProjectType.Created));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] SaveProjectTypeRequest request, CancellationToken cancellationToken)
    {
        await Mediator.Send(new UpdateProjectTypeCommand
        {
            Id = id,
            Name = request.Name,
            NameEn = request.NameEn,
            Slug = request.Slug,
            SortOrder = request.SortOrder,
            IsActive = request.IsActive,
            UpdatedBy = CurrentUserId,
        }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.ProjectType.Updated));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await Mediator.Send(new DeleteProjectTypeCommand { Id = id, DeletedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.ProjectType.Deleted));
    }
}

[Route("api/admin/project-area-ranges")]
public sealed class ProjectAreaRangesController(IMediator mediator) : AdminControllerBase(mediator)
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] Guid? projectTypeId, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetProjectAreaRangesQuery { ProjectTypeId = projectTypeId }, cancellationToken)));

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id, CancellationToken cancellationToken)
        => Ok(ApiResponse<object>.Ok(await Mediator.Send(new GetProjectAreaRangeByIdQuery { Id = id }, cancellationToken)));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] SaveProjectAreaRangeRequest request, CancellationToken cancellationToken)
    {
        var id = await Mediator.Send(new CreateProjectAreaRangeCommand
        {
            ProjectTypeId = request.ProjectTypeId,
            MinSqm = request.MinSqm,
            MaxSqm = request.MaxSqm,
            SortOrder = request.SortOrder,
            IsActive = request.IsActive,
            CreatedBy = CurrentUserId,
        }, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id }, ApiResponse<object>.Ok(new { id }, SuccessMessages.ProjectAreaRange.Created));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] SaveProjectAreaRangeRequest request, CancellationToken cancellationToken)
    {
        await Mediator.Send(new UpdateProjectAreaRangeCommand
        {
            Id = id,
            ProjectTypeId = request.ProjectTypeId,
            MinSqm = request.MinSqm,
            MaxSqm = request.MaxSqm,
            SortOrder = request.SortOrder,
            IsActive = request.IsActive,
            UpdatedBy = CurrentUserId,
        }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.ProjectAreaRange.Updated));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        await Mediator.Send(new DeleteProjectAreaRangeCommand { Id = id, DeletedBy = CurrentUserId }, cancellationToken);
        return Ok(ApiResponse.Ok(SuccessMessages.ProjectAreaRange.Deleted));
    }
}
