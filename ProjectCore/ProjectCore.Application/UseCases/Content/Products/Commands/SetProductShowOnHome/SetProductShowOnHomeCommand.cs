using MediatR;

namespace ProjectCore.Application.UseCases.Content.Products.Commands.SetProductShowOnHome;

/// <summary>Quick toggle from the product list ("Hiển thị trên trang chủ", BR-036).</summary>
public sealed class SetProductShowOnHomeCommand : IRequest<Unit>
{
    public Guid Id { get; init; }
    public bool ShowOnHome { get; init; }
    public Guid UpdatedBy { get; init; }
}
