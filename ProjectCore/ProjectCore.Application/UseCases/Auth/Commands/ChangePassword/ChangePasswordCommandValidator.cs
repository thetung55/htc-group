using FluentValidation;
using ProjectCore.Application.Abstractions.Behaviors;

namespace ProjectCore.Application.UseCases.Auth.Commands.ChangePassword;

public sealed class ChangePasswordCommandValidator : AbstractValidator<ChangePasswordCommand>
{
    public ChangePasswordCommandValidator()
    {
        RuleFor(x => x.CurrentPassword)
            .RequiredField("Mật khẩu hiện tại");

        RuleFor(x => x.NewPassword)
            .RequiredField("Mật khẩu mới")
            .ValidPassword("Mật khẩu mới");
    }
}
