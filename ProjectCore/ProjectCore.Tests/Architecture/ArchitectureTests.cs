using System.Reflection;
using Microsoft.AspNetCore.Mvc;
using ProjectCore.Application;
using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Entities;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Infrastructure.Services;

namespace ProjectCore.Tests.Architecture;

/// <summary>
/// Automated architecture fitness functions enforcing Clean Architecture and DDD boundaries
/// from dotnet-clean-architecture across every CI run.
/// </summary>
public sealed class ArchitectureTests
{
    private static readonly Assembly DomainAssembly = typeof(DomainEntity<>).Assembly;
    private static readonly Assembly ApplicationAssembly = typeof(ProjectCore.Application.DependencyInjection).Assembly;
    private static readonly Assembly InfrastructureAssembly = typeof(ApplicationDbContext).Assembly;
    private static readonly Assembly PresentationAssembly = typeof(Program).Assembly;

    [Fact]
    public void Domain_has_zero_references_to_other_layers_or_external_packages()
    {
        var referenced = DomainAssembly
            .GetReferencedAssemblies()
            .Select(a => a.Name!)
            .ToList();

        Assert.DoesNotContain(referenced, n => n.StartsWith("ProjectCore.", StringComparison.Ordinal));
        Assert.DoesNotContain(referenced, n => n.StartsWith("Microsoft.EntityFrameworkCore", StringComparison.Ordinal));
        Assert.DoesNotContain(referenced, n => n.StartsWith("Microsoft.AspNetCore", StringComparison.Ordinal));
        Assert.DoesNotContain(referenced, n => n.StartsWith("Serilog", StringComparison.Ordinal));
        Assert.DoesNotContain(referenced, n => n.StartsWith("Npgsql", StringComparison.Ordinal));
    }

    [Fact]
    public void Application_does_not_reference_Infrastructure_Presentation_EfCore_AspNetCore_or_Serilog()
    {
        var referenced = ApplicationAssembly
            .GetReferencedAssemblies()
            .Select(a => a.Name!)
            .ToList();

        Assert.Contains("ProjectCore.Domain", referenced);
        Assert.DoesNotContain("ProjectCore.Infrastructure", referenced);
        Assert.DoesNotContain("ProjectCore.Presentation.API", referenced);
        Assert.DoesNotContain(referenced, n => n.StartsWith("Microsoft.EntityFrameworkCore", StringComparison.Ordinal));
        Assert.DoesNotContain(referenced, n => n.StartsWith("Microsoft.AspNetCore", StringComparison.Ordinal));
        Assert.DoesNotContain(referenced, n => n.StartsWith("Serilog", StringComparison.Ordinal));
        Assert.DoesNotContain(referenced, n => n.StartsWith("Npgsql", StringComparison.Ordinal));
    }

    [Fact]
    public void IUnitOfWork_lives_in_Domain_Abstractions()
    {
        Assert.Equal(DomainAssembly, typeof(IUnitOfWork).Assembly);
        Assert.Equal("ProjectCore.Domain.Abstractions", typeof(IUnitOfWork).Namespace);
    }

    [Fact]
    public void Controllers_never_inject_repositories_or_DbContext()
    {
        var controllers = PresentationAssembly
            .GetTypes()
            .Where(t => !t.IsAbstract && typeof(ControllerBase).IsAssignableFrom(t))
            .ToList();

        Assert.NotEmpty(controllers);

        var violations = new List<string>();
        foreach (var controller in controllers)
        {
            var ctorParams = controller
                .GetConstructors(BindingFlags.Public | BindingFlags.Instance)
                .SelectMany(c => c.GetParameters())
                .Select(p => p.ParameterType);

            foreach (var paramType in ctorParams)
            {
                if (paramType == typeof(ApplicationDbContext)
                    || paramType.Name.EndsWith("Repository", StringComparison.Ordinal)
                    || paramType.Assembly == InfrastructureAssembly)
                {
                    violations.Add($"{controller.Name} injects {paramType.FullName}");
                }
            }
        }

        Assert.Empty(violations);
    }

    [Fact]
    public void Presentation_types_do_not_expose_or_depend_on_concrete_Infrastructure_persistence_or_storage()
    {
        var forbiddenTypes = new HashSet<Type>
        {
            typeof(ApplicationDbContext),
            typeof(LocalFileStorage),
            typeof(S3FileStorage),
            typeof(UnitOfWork),
        };

        var violations = new List<string>();
        foreach (var type in PresentationAssembly.GetTypes())
        {
            var memberTypes = type
                .GetConstructors(BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance)
                .SelectMany(c => c.GetParameters().Select(p => p.ParameterType))
                .Concat(type.GetFields(BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance | BindingFlags.Static).Select(f => f.FieldType))
                .Concat(type.GetProperties(BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance | BindingFlags.Static).Select(p => p.PropertyType));

            foreach (var memberType in memberTypes)
            {
                if (forbiddenTypes.Contains(memberType))
                    violations.Add($"{type.FullName} references {memberType.FullName}");
            }
        }

        Assert.Empty(violations);
    }

    [Fact]
    public void Every_UseCase_Command_and_Query_is_sealed_and_uses_CQRS_marker_interfaces()
    {
        var useCaseTypes = ApplicationAssembly
            .GetTypes()
            .Where(t => t.IsClass && !t.IsAbstract && t.Namespace?.StartsWith("ProjectCore.Application.UseCases", StringComparison.Ordinal) == true)
            .ToList();

        var commands = useCaseTypes.Where(t => t.Name.EndsWith("Command", StringComparison.Ordinal)).ToList();
        var queries = useCaseTypes.Where(t => t.Name.EndsWith("Query", StringComparison.Ordinal)).ToList();

        Assert.NotEmpty(commands);
        Assert.NotEmpty(queries);

        var violations = new List<string>();
        foreach (var cmd in commands)
        {
            if (!cmd.IsSealed) violations.Add($"{cmd.Name} must be sealed");
            if (!typeof(IBaseCommand).IsAssignableFrom(cmd)) violations.Add($"{cmd.Name} must implement ICommand or ICommand<TResponse>");
        }

        foreach (var qry in queries)
        {
            if (!qry.IsSealed) violations.Add($"{qry.Name} must be sealed");
            if (!typeof(IBaseQuery).IsAssignableFrom(qry)) violations.Add($"{qry.Name} must implement IQuery<TResponse>");
        }

        Assert.Empty(violations);
    }

    [Fact]
    public void Every_UseCase_Handler_is_sealed_and_implements_ICommandHandler_or_IQueryHandler()
    {
        var handlers = ApplicationAssembly
            .GetTypes()
            .Where(t => t.IsClass
                        && !t.IsAbstract
                        && t.Namespace?.StartsWith("ProjectCore.Application.UseCases", StringComparison.Ordinal) == true
                        && t.Name.EndsWith("Handler", StringComparison.Ordinal))
            .ToList();

        Assert.NotEmpty(handlers);

        var violations = new List<string>();
        foreach (var handler in handlers)
        {
            if (!handler.IsSealed)
                violations.Add($"{handler.Name} must be sealed");

            var implementsCqrsOrEventHandler = handler.GetInterfaces().Any(i =>
                i.IsGenericType
                && (i.GetGenericTypeDefinition() == typeof(ICommandHandler<>)
                    || i.GetGenericTypeDefinition() == typeof(ICommandHandler<,>)
                    || i.GetGenericTypeDefinition() == typeof(IQueryHandler<,>)
                    || i.GetGenericTypeDefinition() == typeof(IDomainEventHandler<>)));

            if (!implementsCqrsOrEventHandler)
                violations.Add($"{handler.Name} must implement ICommandHandler, IQueryHandler, or IDomainEventHandler");
        }

        Assert.Empty(violations);
    }

    [Fact]
    public void Domain_entities_have_no_public_property_setters()
    {
        var entities = DomainAssembly
            .GetTypes()
            .Where(t => t.IsClass
                        && !(t.IsAbstract && t.IsSealed) // exclude static helper classes
                        && t.Namespace?.StartsWith("ProjectCore.Domain.Entities", StringComparison.Ordinal) == true)
            .ToList();

        Assert.NotEmpty(entities);

        var violations = new List<string>();
        foreach (var entity in entities)
        {
            foreach (var prop in entity.GetProperties(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly))
            {
                if (prop.SetMethod is { IsPublic: true })
                    violations.Add($"{entity.Name}.{prop.Name} has a public setter");
            }
        }

        Assert.Empty(violations);
    }

    [Fact]
    public void Domain_repository_async_methods_always_accept_CancellationToken()
    {
        var repositoryInterfaces = DomainAssembly
            .GetTypes()
            .Where(t => t.IsInterface && t.Name.EndsWith("Repository", StringComparison.Ordinal))
            .ToList();

        Assert.NotEmpty(repositoryInterfaces);

        var violations = new List<string>();
        foreach (var repo in repositoryInterfaces)
        {
            foreach (var method in repo.GetMethods())
            {
                var isAsync = typeof(Task).IsAssignableFrom(method.ReturnType)
                              || (method.ReturnType.IsGenericType && method.ReturnType.GetGenericTypeDefinition() == typeof(ValueTask<>))
                              || method.ReturnType == typeof(ValueTask);

                if (isAsync && !method.GetParameters().Any(p => p.ParameterType == typeof(CancellationToken)))
                    violations.Add($"{repo.Name}.{method.Name} is missing a CancellationToken parameter");
            }
        }

        Assert.Empty(violations);
    }

    [Fact]
    public void Domain_repositories_only_manage_Aggregate_Roots()
    {
        var repositoryInterfaces = DomainAssembly
            .GetTypes()
            .Where(t => t.IsInterface && t.Name.EndsWith("Repository", StringComparison.Ordinal))
            .ToList();

        Assert.NotEmpty(repositoryInterfaces);

        var violations = new List<string>();
        foreach (var repo in repositoryInterfaces)
        {
            foreach (var method in repo.GetMethods())
            {
                var entityTypes = method.GetParameters()
                    .Select(p => p.ParameterType)
                    .Where(IsDomainEntityType);

                foreach (var entityType in entityTypes)
                {
                    if (!typeof(IAggregateRoot).IsAssignableFrom(entityType))
                        violations.Add($"{repo.Name}.{method.Name} manages non-aggregate-root entity {entityType.Name}");
                }
            }
        }

        Assert.Empty(violations);
    }

    [Fact]
    public void Domain_events_are_sealed_and_implement_IDomainEvent()
    {
        var events = DomainAssembly
            .GetTypes()
            .Where(t => t.IsClass
                        && !t.IsAbstract
                        && t.Namespace?.StartsWith("ProjectCore.Domain.Events", StringComparison.Ordinal) == true)
            .ToList();

        Assert.NotEmpty(events);

        var violations = new List<string>();
        foreach (var ev in events)
        {
            if (!ev.IsSealed) violations.Add($"{ev.Name} must be sealed");
            if (!typeof(IDomainEvent).IsAssignableFrom(ev)) violations.Add($"{ev.Name} must implement IDomainEvent");
        }

        Assert.Empty(violations);
    }

    private static bool IsDomainEntityType(Type type)
        => type.IsClass
           && !type.IsAbstract
           && type.Assembly == DomainAssembly
           && type.Namespace?.StartsWith("ProjectCore.Domain.Entities", StringComparison.Ordinal) == true;
}
