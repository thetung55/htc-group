using DotNetEnv;
using OpenTelemetry.Trace;
using ProjectCore.Application;
using ProjectCore.Application.Diagnostics;
using ProjectCore.Infrastructure;
using ProjectCore.Presentation.API.Cli;
using ProjectCore.Presentation.API.Extensions;

Env.Load();
ObservabilityExtensions.CreateBootstrapLogger();

var cli = await CliCommandRouter.TryHandlePreHostAsync(args);
if (cli.ImmediateExitCode is { } preHostExitCode)
    return preHostExitCode;

var builder = WebApplication.CreateBuilder(cli.HostArgs);

builder.AddObservability();

builder.Services
    .AddApplication()
    .AddInfrastructure(builder.Configuration, builder.Environment.ContentRootPath)
    .AddPresentation(builder.Configuration, builder.Environment);

DatabaseBootstrapExtensions.EnsureValidErrorCatalog();

var app = builder.Build();
var tracing = app.StartTracing();

if (!await app.TryApplyStartupMigrationsAsync(cli.SkipStartupMigration))
    return 1;

if (cli.HostCommand is not null)
{
    int exitCode;
    using (AppTracing.Start($"Cli {args[0]}"))
        exitCode = await cli.HostCommand.ExecuteAuditedAsync(app.Services, args[0]);

    tracing.ForceFlush(timeoutMilliseconds: 5000);
    return exitCode;
}

if (!await app.TrySeedStartupDataAsync())
    return 1;

app.UsePresentationPipeline();

app.Run();
return 0;

public partial class Program;
