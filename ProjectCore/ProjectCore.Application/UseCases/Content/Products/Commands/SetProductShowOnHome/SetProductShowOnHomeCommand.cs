using ProjectCore.Application.Abstractions.Messaging;
using MediatR;

namespace ProjectCore.Application.UseCases.Content.Products.Commands.SetProductShowOnHome;

/// <summary>Quick toggle from the product list ("Hiá»ƒn thá»‹ trÃªn trang chá»§", BR-036).</summary>
public sealed class SetProductShowOnHomeCommand : ICommand
{
    public Guid Id { get; init; }
    public bool ShowOnHome { get; init; }
    public Guid UpdatedBy { get; init; }
}
