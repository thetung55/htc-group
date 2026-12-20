using System.Security.Claims;
using Npgsql;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;
using ProjectCore.Application.Diagnostics;
using ProjectCore.Presentation.API.Observability;
using Prometheus;
using Serilog;
using Serilog.Events;
using Serilog.Sinks.Grafana.Loki;

namespace ProjectCore.Presentation.API.Extensions;

public static class ObservabilityExtensions
{
    private const string ConsoleTemplate =
        "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj} {TraceId}{NewLine}{Exception}";

    public static void CreateBootstrapLogger()
    {
        Log.Logger = new LoggerConfiguration()
            .WriteTo.Console()
            .CreateBootstrapLogger();

        Log.Information("Starting up application...");
    }

    public static WebApplicationBuilder AddObservability(this WebApplicationBuilder builder)
    {
        ConfigureSerilog(builder);
        ConfigureOpenTelemetry(builder);
        return builder;
    }

    public static WebApplication UseObservabilityRequestLogging(this WebApplication app)
    {
        app.UseSerilogRequestLogging(options =>
        {
            // Probes run every few seconds; keep them out of the logs unless they fail.
            options.GetLevel = (http, _, ex) =>
                ex is not null || http.Response.StatusCode >= 500 ? LogEventLevel.Error
                : IsProbe(http) ? LogEventLevel.Verbose
                : LogEventLevel.Information;
            options.EnrichDiagnosticContext = (diag, http) =>
            {
                diag.Set("RequestHost", http.Request.Host.Value);
                diag.Set("RequestScheme", http.Request.Scheme);
                diag.Set("UserAgent", http.Request.Headers.UserAgent.ToString());
                if (http.User.Identity?.IsAuthenticated == true)
                {
                    diag.Set("UserId", http.User.FindFirstValue(ClaimTypes.NameIdentifier));
                    diag.Set("UserName", http.User.FindFirstValue(ClaimTypes.Name));
                }
            };
        });

        return app;
    }

    /// <summary>
    /// Exposes /metrics for Prometheus scraping.
    /// Placed after auth so /metrics is accessible without JWT (standard practice).
    /// </summary>
    public static WebApplication UseObservabilityMetrics(this WebApplication app)
    {
        app.MapMetrics();
        return app;
    }

    /// <summary>
    /// Starts tracing now instead of when the web server starts, so CLI commands and the startup seed are traced too.
    /// </summary>
    public static TracerProvider StartTracing(this WebApplication app)
        => app.Services.GetRequiredService<TracerProvider>();

    private static bool IsProbe(HttpContext http)
        => http.Request.Path.StartsWithSegments("/health") || http.Request.Path.StartsWithSegments("/metrics");

    private static void ConfigureSerilog(WebApplicationBuilder builder)
    {
        builder.Host.UseSerilog((context, services, cfg) =>
        {
            // Defaults for containers, which have no appsettings.json; configuration below can override them.
            cfg.MinimumLevel.Override("Microsoft.AspNetCore", LogEventLevel.Warning)
               .MinimumLevel.Override("Microsoft.EntityFrameworkCore", LogEventLevel.Warning)
               .ReadFrom.Configuration(context.Configuration)
               .ReadFrom.Services(services)
               .Enrich.FromLogContext()
               .Enrich.With<TraceIdEnricher>()
               .Enrich.WithProperty("Application", "ProjectCore.API")
               .Enrich.WithProperty("Environment", context.HostingEnvironment.EnvironmentName);

            // Ensure stdout logging works in containers where appsettings.json is not present (e.g. Render / Cloud Run).
            if (!context.Configuration.GetSection("Serilog:WriteTo").GetChildren().Any())
            {
                cfg.WriteTo.Console(outputTemplate: ConsoleTemplate);
            }

            // Push logs to Grafana Loki when configured (docker / production).
            var lokiUri = context.Configuration["Loki:Uri"];
            if (!string.IsNullOrEmpty(lokiUri))
            {
                cfg.WriteTo.GrafanaLoki(
                    lokiUri,
                    labels:
                    [
                        new LokiLabel { Key = "app", Value = "projectcore-api" },
                        new LokiLabel { Key = "environment", Value = context.HostingEnvironment.EnvironmentName },
                    ],
                    propertiesAsLabels: ["Level", "SourceContext"],
                    // Drop logs instead of filling the memory when Loki is down.
                    queueLimit: 10_000);

                Log.Information("Loki sink registered. Uri={LokiUri}", lokiUri);
            }
        });
    }

    private static void ConfigureOpenTelemetry(WebApplicationBuilder builder)
    {
        var otlpEndpoint = builder.Configuration["Otel:Endpoint"];
        Uri.TryCreate(builder.Configuration["Loki:Uri"], UriKind.Absolute, out var lokiUri);

        builder.Services.AddOpenTelemetry()
            .ConfigureResource(r => r.AddService(
                serviceName: "ProjectCore.API",
                serviceVersion: "1.0.0"))
            .WithTracing(tracing =>
            {
                tracing
                    .SetSampler(new ParentBasedSampler(new RootSpanSampler()))
                    .AddSource(AppTracing.SourceName)
                    .AddAspNetCoreInstrumentation(o =>
                    {
                        o.RecordException = true;
                        o.Filter = http => !IsProbe(http);
                    })
                    .AddHttpClientInstrumentation(o =>
                        // The log sink's own pushes to Loki are not part of any request.
                        o.FilterHttpRequestMessage = request =>
                            lokiUri is null || request.RequestUri?.Authority != lokiUri.Authority)
                    // SQL text only: parameter values are never recorded.
                    .AddNpgsql();

                if (!string.IsNullOrEmpty(otlpEndpoint))
                {
                    tracing.AddOtlpExporter(o => o.Endpoint = new Uri(otlpEndpoint));
                    Log.Information("OTLP trace exporter registered. Endpoint={OtlpEndpoint}", otlpEndpoint);
                }
            });
    }
}
