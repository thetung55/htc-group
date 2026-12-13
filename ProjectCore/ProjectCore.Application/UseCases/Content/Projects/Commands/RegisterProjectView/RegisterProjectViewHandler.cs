using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Projects.Commands.RegisterProjectView;

public sealed class RegisterProjectViewHandler(
    IProjectRepository projectRepository,
    IRecentActionGuard recentActionGuard,
    IUnitOfWork unitOfWork) : ICommandHandler<RegisterProjectViewCommand, long>
{
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(30);

    public async Task<long> Handle(RegisterProjectViewCommand command, CancellationToken cancellationToken)
    {
        var project = await PublicSlug.FindAsync(command.Slug,
                          slug => projectRepository.GetBySlugAsync(slug, publishedOnly: true, cancellationToken))
                      ?? throw new ContentNotFoundException(ErrorCodes.Project.NotFound);

        if (recentActionGuard.TryRegister($"project-view:{project.Id}:{command.ClientKey}", Window))
        {
            project.IncrementViews();
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
        return project.ViewCount;
    }
}
