using Microsoft.Extensions.Logging.Abstractions;
using NSubstitute;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.UseCases.Auth.Commands.Register;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.RoleRepository;
using ProjectCore.Domain.ValueObjects.Permission;
using ProjectCore.Domain.ValueObjects.Role;

namespace ProjectCore.Tests.Auth.Handlers;

public sealed class RegisterHandlerTests
{
    private readonly InMemoryUsers _users = new();
    private readonly IRoleRepository _roles = Substitute.For<IRoleRepository>();
    private readonly IPermissionQueryRepository _permissions = Substitute.For<IPermissionQueryRepository>();
    private readonly FakeUnitOfWork _uow = new();
    private readonly TestAuthFlowConfig _config = new();
    private readonly Role _userRole = new(Guid.NewGuid(), new RoleName("USER"), Guid.Empty);

    public RegisterHandlerTests()
    {
        _roles.GetByNameAsync(Arg.Is<RoleName>(r => r.Value == "USER"), Arg.Any<CancellationToken>()).Returns(_userRole);
        _permissions.GetPermissionsByUserIdAsync(Arg.Any<Guid>(), Arg.Any<CancellationToken>())
            .Returns(new List<PermissionCode>());
    }

    private RegisterHandler Handler() =>
        new(_users, _roles, _permissions, new FakePasswordHasher(), _uow, _config, NullLogger<RegisterHandler>.Instance);

    private static RegisterCommand Command(string userName = "alice", string email = "Alice@Example.com", string? fullName = "Alice Nguyen") =>
        new() { UserName = userName, Email = email, Password = "Passw0rd!", FullName = fullName };

    [Fact]
    public async Task Creates_user_with_hashed_password_profile_and_default_role()
    {
        var result = await Handler().Handle(Command(), default);

        var user = Assert.Single(_users.Items);
        Assert.Equal(user.Id, result.UserId);
        Assert.Equal("alice", result.UserName);
        Assert.Equal("alice@example.com", result.Email); // Email value object lower-cases
        Assert.Equal("hash:Passw0rd!", user.PasswordHash);
        Assert.Equal("Alice Nguyen", user.FullName?.Value);
        Assert.Equal(user.Id, user.CreatedBy); // self-registered = own creator
        Assert.Equal(_userRole.Id, Assert.Single(user.UserRoles).RoleId);
        Assert.Empty(result.Permissions);
        Assert.Equal(1, _uow.Saves);
    }

    [Fact]
    public async Task Without_full_name_profile_stays_empty()
    {
        await Handler().Handle(Command(fullName: "  "), default);
        Assert.Null(Assert.Single(_users.Items).FullName);
    }

    [Fact]
    public async Task Refused_when_registration_is_disabled()
    {
        _config.RegistrationEnabled = false;
        await Assert.ThrowsAsync<RegistrationDisabledException>(() => Handler().Handle(Command(), default));
        Assert.Empty(_users.Items);
    }

    [Fact]
    public async Task Duplicate_email_is_rejected_case_insensitively()
    {
        _users.Add("bob", "alice@example.com", "x");
        await Assert.ThrowsAsync<UserEmailAlreadyExistsException>(() => Handler().Handle(Command(email: "ALICE@example.com"), default));
    }

    [Fact]
    public async Task Duplicate_user_name_is_rejected()
    {
        _users.Add("alice", "other@example.com", "x");
        await Assert.ThrowsAsync<UserNameAlreadyExistsException>(() => Handler().Handle(Command(), default));
    }

    [Fact]
    public async Task Invalid_email_is_a_validation_error()
    {
        await Assert.ThrowsAsync<DomainValidationException>(() => Handler().Handle(Command(email: "not-an-email"), default));
        Assert.Empty(_users.Items);
    }

    [Fact]
    public async Task Missing_default_role_still_creates_the_user_without_role()
    {
        _config.DefaultRoleName = "MEMBER";
        await Handler().Handle(Command(), default);
        Assert.Empty(Assert.Single(_users.Items).UserRoles);
    }

    [Fact]
    public async Task No_default_role_configured_skips_the_role_lookup()
    {
        _config.DefaultRoleName = null;
        await Handler().Handle(Command(), default);
        Assert.Empty(Assert.Single(_users.Items).UserRoles);
        await _roles.DidNotReceiveWithAnyArgs().GetByNameAsync(default!, default);
    }

    [Fact]
    public async Task Returns_the_permissions_of_the_new_user()
    {
        _permissions.GetPermissionsByUserIdAsync(Arg.Any<Guid>(), Arg.Any<CancellationToken>())
            .Returns(new List<PermissionCode> { new("Posts.GetAll") });
        var result = await Handler().Handle(Command(), default);
        Assert.Single(result.Permissions);
    }
}
