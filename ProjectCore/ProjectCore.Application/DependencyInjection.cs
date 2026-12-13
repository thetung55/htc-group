using System.Reflection;
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using ProjectCore.Application.Abstractions.Behaviors;

namespace ProjectCore.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        var assembly = Assembly.GetExecutingAssembly();

        // Register all MediatR handlers in this assembly automatically.
        services.AddMediatR(cfg =>
        {
            cfg.RegisterServicesFromAssembly(assembly);

            // Pipeline behaviors (executed in registration order for each request):
            cfg.AddOpenBehavior(typeof(LoggingBehavior<,>));
            cfg.AddOpenBehavior(typeof(ValidationBehavior<,>));
        });

        services.AddValidatorsFromAssembly(assembly);

        // Auth session helper shared by auth flow handlers
        services.AddScoped<UseCases.Auth.AuthSessionIssuer>();

        // Content (CMS) helpers shared by several handlers
        services.AddScoped<Common.Content.CategoryRepositories>();
        services.AddScoped<UseCases.Content.Products.ProductWriter>();
        services.AddScoped<UseCases.Content.Posts.PostWriter>();
        services.AddScoped<UseCases.Content.Projects.ProjectWriter>();
        services.AddScoped<UseCases.Content.Downloads.DownloadFileWriter>();

        return services;
    }
}
