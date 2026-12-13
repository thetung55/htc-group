using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.Projects.Commands.RegisterProjectView;

public sealed class RegisterProjectViewCommand : ICommand<long>
{
    public string Slug { get; init; } = default!;
    public string ClientKey { get; init; } = default!;
}
