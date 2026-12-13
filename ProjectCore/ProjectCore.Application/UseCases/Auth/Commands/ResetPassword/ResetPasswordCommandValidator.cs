using FluentValidation;
using ProjectCore.Application.Abstractions.Behaviors;
using ProjectCore.Domain.Errors;

namespace ProjectCore.Application.UseCases.Auth.Commands.ResetPassword;

public sealed class ResetPasswordCommandValidator : AbstractValidator<ResetPasswordCommand>
{
    public ResetPasswordCommandValidator()
    {
        RuleFor(x => x.Token)
            .RequiredField("Mã đặt lại mật khẩu")
            .MaximumLength(200)
            .WithErrorCode(ErrorCodes.Common.MaxLength.Code.ToString())
            .WithMessage(ErrorCodes.Common.MaxLength.Format("Mã đặt lại mật khẩu", 200));

        RuleFor(x => x.NewPassword)
            .RequiredField("Mật khẩu mới")
            .ValidPassword("Mật khẩu mới");
    }
}
