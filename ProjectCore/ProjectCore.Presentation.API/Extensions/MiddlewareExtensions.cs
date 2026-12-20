using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.FileProviders;
using Prometheus;
using ProjectCore.Application.Interfaces;
using ProjectCore.Presentation.API.Middleware;

namespace ProjectCore.Presentation.API.Extensions;

public static class MiddlewareExtensions
{
    public static WebApplication UsePresentationPipeline(this WebApplication app)
    {
        // Must run first so Request.Scheme and RemoteIpAddress reflect X-Forwarded-Proto/For behind a reverse proxy.
        app.UseForwardedHeaders();
        app.UseMiddleware<TraceIdHeaderMiddleware>();
        app.UseObservabilityRequestLogging();

        // Swagger JSON spec available in all environments (internal tooling / CI).
        // UI only in Development to avoid leaking API surface.
        app.UseSwagger();
        if (app.Environment.IsDevelopment())
        {
            app.UseSwaggerUI(options =>
            {
                options.SwaggerEndpoint("/swagger/v1/swagger.json", "ProjectCore API v1");
                options.RoutePrefix = "swagger";
                options.DisplayRequestDuration();
            });
        }

        // CORS before ExceptionMiddleware and HttpsRedirection:
        // - preflight OPTIONS must receive CORS headers, not a 307 redirect
        // - error responses from ExceptionMiddleware retain the CORS headers already set here
        app.UseCors(PresentationServiceExtensions.NextJsCorsPolicy);
        // Outside ExceptionMiddleware, so a failed request is counted with its final status code.
        app.UseHttpMetrics();
        app.UseMiddleware<AdminActionAuditMiddleware>();
        app.UseMiddleware<ExceptionMiddleware>();

        app.UseLocalMediaFiles();

        if (!app.Environment.IsDevelopment())
        {
            app.UseHttpsRedirection();
        }

        app.UseAuthentication();
        app.UseAuthorization();
        app.UseRateLimiter();

        app.UseObservabilityMetrics();
        app.MapHealthChecks("/health", new HealthCheckOptions
        {
            ResponseWriter = WriteHealthCheckResponseAsync,
        });
        app.MapExternalMediaRedirects();
        app.MapControllers();

        return app;
    }

    private static void UseLocalMediaFiles(this WebApplication app)
    {
        var serving = app.Services.GetService<FileStorageServingOptions>();
        if (serving?.Mode != FileStorageServingMode.LocalDirectory || string.IsNullOrWhiteSpace(serving.LocalRootPath))
            return;

        app.UseStaticFiles(new StaticFileOptions
        {
            FileProvider = new PhysicalFileProvider(serving.LocalRootPath),
            RequestPath = "/uploads",
            OnPrepareResponse = ctx =>
            {
                ctx.Context.Response.Headers["X-Content-Type-Options"] = "nosniff";
                ctx.Context.Response.Headers.CacheControl = "public, max-age=2592000";
            },
        });
    }

    private static void MapExternalMediaRedirects(this WebApplication app)
    {
        var serving = app.Services.GetService<FileStorageServingOptions>();
        if (serving?.Mode != FileStorageServingMode.ExternalRedirect || string.IsNullOrWhiteSpace(serving.RedirectBaseUrl))
            return;

        // When using Cloudflare R2 / S3, redirect legacy /uploads/... URLs (e.g. inside imported ContentHtml) to the public CDN URL.
        var publicBaseUrl = serving.RedirectBaseUrl;
        app.MapMethods("/uploads/{**path}", ["GET", "HEAD"], (string path) =>
            Results.Redirect(publicBaseUrl + path.TrimStart('/'), permanent: false));
    }

    private static Task WriteHealthCheckResponseAsync(HttpContext context, HealthReport report)
    {
        var payload = new
        {
            status = report.Status.ToString(),
            totalDurationMs = Math.Round(report.TotalDuration.TotalMilliseconds, 2),
            checks = report.Entries.ToDictionary(
                e => e.Key,
                e => new
                {
                    status = e.Value.Status.ToString(),
                    description = e.Value.Description,
                    durationMs = Math.Round(e.Value.Duration.TotalMilliseconds, 2),
                }),
        };

        return context.Response.WriteAsJsonAsync(payload);
    }
}
