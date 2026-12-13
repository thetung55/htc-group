using FluentValidation;
using ProjectCore.Application.Abstractions.Behaviors;
using ProjectCore.Domain.Errors;

namespace ProjectCore.Application.UseCases.Auth.Commands.Register;

public sealed class RegisterCommandValidator : AbstractValidator<RegisterCommand>
{
    public RegisterCommandValidator()
    {
        RuleFor(x => x.UserName)
            .RequiredField("Tên đăng nhập")
            .Length(3, 50)
            .WithErrorCode(ErrorCodes.Common.LengthBetween.Code.ToString())
            .WithMessage(ErrorCodes.Common.LengthBetween.Format("Tên đăng nhập", 3, 50));

        RuleFor(x => x.Email)
            .RequiredField("Email")
            .MaximumLength(256)
            .WithErrorCode(ErrorCodes.Common.MaxLength.Code.ToString())
            .WithMessage(ErrorCodes.Common.MaxLength.Format("Email", 256))
            .EmailAddress()
            .WithErrorCode(ErrorCodes.Common.InvalidEmail.Code.ToString())
            .WithMessage(ErrorCodes.Common.InvalidEmail.Format("Email"));

        RuleFor(x => x.Password)
            .RequiredField("Mật khẩu")
            .ValidPassword("Mật khẩu");

        RuleFor(x => x.FullName)
            .MaximumLength(200)
            .When(x => x.FullName is not null)
            .WithErrorCode(ErrorCodes.Common.MaxLength.Code.ToString())
            .WithMessage(ErrorCodes.Common.MaxLength.Format("Họ và tên", 200));
    }
}
