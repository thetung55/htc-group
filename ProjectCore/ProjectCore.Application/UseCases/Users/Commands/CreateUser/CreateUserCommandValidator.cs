using FluentValidation;
using ProjectCore.Application.Abstractions.Behaviors;
using ProjectCore.Domain.Errors;

namespace ProjectCore.Application.UseCases.Users.Commands.CreateUser;

public sealed class CreateUserCommandValidator : AbstractValidator<CreateUserCommand>
{
    public CreateUserCommandValidator()
    {
        RuleFor(x => x.UserName)
            .RequiredField("Tên đăng nhập")
            .Length(3, 50)
            .WithErrorCode(ErrorCodes.Common.LengthBetween.Code.ToString())
            .WithMessage(ErrorCodes.Common.LengthBetween.Format("Tên đăng nhập", 3, 50));

        RuleFor(x => x.Email)
            .RequiredField("Email")
            .EmailAddress()
            .WithErrorCode(ErrorCodes.Common.InvalidEmail.Code.ToString())
            .WithMessage(ErrorCodes.Common.InvalidEmail.Format("Email"));

        RuleFor(x => x.Password)
            .RequiredField("Mật khẩu")
            .MinimumLength(6)
            .WithErrorCode(ErrorCodes.Common.MinLength.Code.ToString())
            .WithMessage(ErrorCodes.Common.MinLength.Format("Mật khẩu", 6));
    }
}
