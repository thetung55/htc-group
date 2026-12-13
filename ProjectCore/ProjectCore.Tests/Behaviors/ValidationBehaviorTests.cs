using ProjectCore.Application.Abstractions.Behaviors;
using ProjectCore.Application.Exceptions;
using ProjectCore.Application.UseCases.Roles.Commands.CreateRole;
using ProjectCore.Application.UseCases.Users.Commands.CreateUser;
using ProjectCore.Domain.Errors;

namespace ProjectCore.Tests.Behaviors;

public sealed class ValidationBehaviorTests
{
    [Fact]
    public async Task Invalid_command_throws_RequestValidationException_with_catalog_codes_before_handler_runs()
    {
        var behavior = new ValidationBehavior<CreateUserCommand, Guid>([new CreateUserCommandValidator()]);
        var handlerCalled = false;

        var ex = await Assert.ThrowsAsync<RequestValidationException>(() =>
            behavior.Handle(
                new CreateUserCommand { UserName = "ab", Email = "bad-email", Password = "123", CreatedBy = Guid.NewGuid() },
                () =>
                {
                    handlerCalled = true;
                    return Task.FromResult(Guid.NewGuid());
                },
                CancellationToken.None));

        Assert.False(handlerCalled);
        Assert.Contains(ex.Errors, e => e.Field == "userName" && e.Code == ErrorCodes.Common.LengthBetween.Code);
        Assert.Contains(ex.Errors, e => e.Field == "email" && e.Code == ErrorCodes.Common.InvalidEmail.Code);
        Assert.Contains(ex.Errors, e => e.Field == "password" && e.Code == ErrorCodes.Common.MinLength.Code);
    }

    [Fact]
    public async Task Valid_command_invokes_next_handler_and_returns_result()
    {
        var expectedId = Guid.NewGuid();
        var behavior = new ValidationBehavior<CreateRoleCommand, Guid>([new CreateRoleCommandValidator()]);

        var actualId = await behavior.Handle(
            new CreateRoleCommand { RoleName = "CONTENT_MANAGER", Description = "Quản lý nội dung", CreatedBy = Guid.NewGuid() },
            () => Task.FromResult(expectedId),
            CancellationToken.None);

        Assert.Equal(expectedId, actualId);
    }
}
