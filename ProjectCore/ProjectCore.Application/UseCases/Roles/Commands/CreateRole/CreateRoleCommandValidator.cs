using FluentValidation;
using ProjectCore.Application.Abstractions.Behaviors;
using ProjectCore.Domain.Errors;

namespace ProjectCore.Application.UseCases.Roles.Commands.CreateRole;

public sealed class CreateRoleCommandValidator : AbstractValidator<CreateRoleCommand>
{
    public CreateRoleCommandValidator()
    {
        RuleFor(x => x.RoleName)
            .RequiredField("Tên vai trò")
            .MaximumLength(50)
            .WithErrorCode(ErrorCodes.Common.MaxLength.Code.ToString())
            .WithMessage(ErrorCodes.Common.MaxLength.Format("Tên vai trò", 50));

        RuleFor(x => x.Description)
            .MaximumLength(500)
            .When(x => x.Description is not null)
            .WithErrorCode(ErrorCodes.Common.MaxLength.Code.ToString())
            .WithMessage(ErrorCodes.Common.MaxLength.Format("Mô tả", 500));
    }
}
