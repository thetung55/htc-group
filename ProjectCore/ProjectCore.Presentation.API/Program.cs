using DotNetEnv;
using ProjectCore.Application;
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

if (!await app.TryApplyStartupMigrationsAsync(cli.SkipStartupMigration))
    return 1;

if (cli.HostCommand is not null)
    return await cli.HostCommand.ExecuteAsync(app.Services);

if (!await app.TrySeedStartupDataAsync())
    return 1;

app.UsePresentationPipeline();

app.Run();
return 0;

public partial class Program;
