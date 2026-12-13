using MediatR;
using Microsoft.EntityFrameworkCore;
using NSubstitute;
using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Events;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.ValueObjects.Content;
using ProjectCore.Domain.ValueObjects.User;
using ProjectCore.Infrastructure.Persistence;

namespace ProjectCore.Tests.DomainModel;

public sealed class DomainEventsAndValueObjectsTests
{
    [Fact]
    public void User_raises_domain_events_on_create_password_change_and_role_updates()
    {
        var userId = Guid.NewGuid();
        var actorId = Guid.NewGuid();
        var roleId = Guid.NewGuid();

        var user = new User(userId, new UserName("tester"), new Email("tester@example.com"), "hash1", actorId);
        var created = Assert.Single(user.GetDomainEvents());
        var createdEvent = Assert.IsType<UserCreatedDomainEvent>(created);
        Assert.Equal(userId, createdEvent.UserId);
        Assert.Equal("tester", createdEvent.UserName);
        Assert.Equal("tester@example.com", createdEvent.Email);

        user.ClearDomainEvents();
        Assert.Empty(user.GetDomainEvents());

        user.ChangePassword("hash2", actorId);
        user.SetRoles([roleId], actorId);

        var events = user.GetDomainEvents();
        Assert.Equal(2, events.Count);
        Assert.IsType<UserPasswordChangedDomainEvent>(events[0]);
        var rolesEvent = Assert.IsType<UserRolesUpdatedDomainEvent>(events[1]);
        Assert.Equal([roleId], rolesEvent.RoleIds);
    }

    [Fact]
    public void HexColor_validates_and_normalizes_to_lowercase()
    {
        var color = new HexColor("  #00ABCD ");
        Assert.Equal("#00abcd", color.Value);
        Assert.Equal(new HexColor("#00abcd"), color);

        var ex = Assert.Throws<DomainValidationException>(() => new HexColor("not-a-hex"));
        Assert.Equal(ErrorCodes.HomeContent.InvalidColorHex.Code, ex.Error.Code);
    }

    [Fact]
    public void WebsiteUrl_allows_http_https_and_rejects_unsafe_schemes()
    {
        var url = new WebsiteUrl("  https://example.com/path  ");
        Assert.Equal("https://example.com/path", url.Value);
        Assert.Null(WebsiteUrl.FromNullable("   "));

        var ex = Assert.Throws<DomainValidationException>(() => new WebsiteUrl("javascript:alert(1)"));
        Assert.Equal(ErrorCodes.HomeContent.InvalidPartnerWebsite.Code, ex.Error.Code);
    }

    [Fact]
    public void AreaRange_enforces_positive_ordered_bounds_and_inclusive_contains()
    {
        var range = new AreaRange(100m, 250m);
        Assert.True(range.Contains(100m));
        Assert.True(range.Contains(175m));
        Assert.True(range.Contains(250m));
        Assert.False(range.Contains(99.9m));
        Assert.False(range.Contains(250.1m));

        var zeroEx = Assert.Throws<DomainValidationException>(() => new AreaRange(0m, 100m));
        Assert.Equal(ErrorCodes.Project.InvalidAreaRangeBounds.Code, zeroEx.Error.Code);

        var orderEx = Assert.Throws<DomainValidationException>(() => new AreaRange(200m, 100m));
        Assert.Equal(ErrorCodes.Project.InvalidAreaRangeOrder.Code, orderEx.Error.Code);
    }

    [Fact]
    public async Task DomainEventNotification_wraps_event_for_MediatR_handlers()
    {
        var publisher = Substitute.For<IPublisher>();
        var ev = new UserPasswordChangedDomainEvent(Guid.NewGuid(), DateTime.UtcNow, Guid.NewGuid(), Guid.NewGuid());
        var notification = new DomainEventNotification<UserPasswordChangedDomainEvent>(ev);

        await publisher.Publish(notification, CancellationToken.None);

        await publisher.Received(1).Publish(
            Arg.Is<DomainEventNotification<UserPasswordChangedDomainEvent>>(n => n.DomainEvent == ev),
            CancellationToken.None);
    }

    [Fact]
    public void EfCore_model_has_no_pending_schema_changes_against_migrations()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseNpgsql("Host=localhost;Database=model_check;Username=test;Password=test",
                b => b.MigrationsAssembly("ProjectCore.Infrastructure"))
            .Options;

        using var db = new ApplicationDbContext(options);
        Assert.False(db.Database.HasPendingModelChanges());
    }
}
