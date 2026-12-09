using System.Reflection;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using ProjectCore.Application.Pipeline;

namespace ProjectCore.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        // Register all IRequestHandler<,> implementations in this assembly automatically.
        // No more manual handler registrations — MediatR scans the assembly.
        services.AddMediatR(cfg =>
        {
            cfg.RegisterServicesFromAssembly(Assembly.GetExecutingAssembly());

            // Pipeline behaviors (executed in registration order for each request):
            cfg.AddBehavior(typeof(IPipelineBehavior<,>), typeof(LoggingBehavior<,>));
        });

        // Content (CMS) helpers shared by several handlers
        services.AddScoped<Common.Content.CategoryRepositories>();
        services.AddScoped<UseCases.Content.Products.ProductWriter>();
        services.AddScoped<UseCases.Content.Posts.PostWriter>();
        services.AddScoped<UseCases.Content.Projects.ProjectWriter>();
        services.AddScoped<UseCases.Content.Downloads.DownloadFileWriter>();

        // Startup seed (resolved explicitly in Program.cs)
        services.AddScoped<UseCases.SeedData.SeedDataHandler>();

        return services;
    }
}
