using MediatR;

namespace ProjectCore.Application.UseCases.Content.Projects.Commands.RegisterProjectView;

public sealed class RegisterProjectViewCommand : IRequest<long>
{
    public string Slug { get; init; } = default!;
    public string ClientKey { get; init; } = default!;
}
