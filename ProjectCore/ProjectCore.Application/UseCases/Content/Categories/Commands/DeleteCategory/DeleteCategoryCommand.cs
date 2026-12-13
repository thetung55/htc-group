using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Common.Content;

namespace ProjectCore.Application.UseCases.Content.Categories.Commands.DeleteCategory;

public sealed class DeleteCategoryCommand : ICommand
{
    public CategoryKind Kind { get; init; }
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}
