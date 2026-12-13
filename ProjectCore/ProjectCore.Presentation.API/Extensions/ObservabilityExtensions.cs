using OpenTelemetry.Resources;
using OpenTelemetry.Trace;
using Prometheus;
using Serilog;
using Serilog.Sinks.Grafana.Loki;

namespace ProjectCore.Presentation.API.Extensions;

public static class ObservabilityExtensions
{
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
            options.EnrichDiagnosticContext = (diag, http) =>
            {
                diag.Set("RequestHost", http.Request.Host.Value);
                diag.Set("RequestScheme", http.Request.Scheme);
                diag.Set("UserAgent", http.Request.Headers.UserAgent.ToString());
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
        app.UseHttpMetrics();
        app.MapMetrics();
        return app;
    }

    private static void ConfigureSerilog(WebApplicationBuilder builder)
    {
        builder.Host.UseSerilog((context, services, cfg) =>
        {
            cfg.ReadFrom.Configuration(context.Configuration)
               .ReadFrom.Services(services)
               .Enrich.FromLogContext()
               .Enrich.WithProperty("Application", "ProjectCore.API")
               .Enrich.WithProperty("Environment", context.HostingEnvironment.EnvironmentName);

            // Ensure stdout logging works in containers where appsettings.json is not present (e.g. Render / Cloud Run).
            if (!context.Configuration.GetSection("Serilog:WriteTo").GetChildren().Any())
            {
                cfg.WriteTo.Console(outputTemplate: "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj}{NewLine}{Exception}");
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
                    propertiesAsLabels: ["Level", "SourceContext"]);

                Log.Information("Loki sink registered. Uri={LokiUri}", lokiUri);
            }
        });
    }

    private static void ConfigureOpenTelemetry(WebApplicationBuilder builder)
    {
        var otlpEndpoint = builder.Configuration["Otel:Endpoint"];

        builder.Services.AddOpenTelemetry()
            .ConfigureResource(r => r.AddService(
                serviceName: "ProjectCore.API",
                serviceVersion: "1.0.0"))
            .WithTracing(tracing =>
            {
                tracing
                    .AddAspNetCoreInstrumentation(o => o.RecordException = true)
                    .AddHttpClientInstrumentation();

                if (!string.IsNullOrEmpty(otlpEndpoint))
                {
                    tracing.AddOtlpExporter(o => o.Endpoint = new Uri(otlpEndpoint));
                    Log.Information("OTLP trace exporter registered. Endpoint={OtlpEndpoint}", otlpEndpoint);
                }
            });
    }
}
