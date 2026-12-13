using System.Text;
using System.Threading.RateLimiting;
using DotNetEnv;
using MediatR;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.FileProviders;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;
using ProjectCore.Application;
using ProjectCore.Application.UseCases.Content.Import.Commands.ImportLegacyContent;
using ProjectCore.Application.UseCases.Content.Projects.Commands.MigrateProjects;
using ProjectCore.Application.UseCases.Permissions.Scan;
using ProjectCore.Application.UseCases.SeedData;
using ProjectCore.Infrastructure;
using ProjectCore.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using ProjectCore.Infrastructure.Services;
using ProjectCore.Presentation.API.Authentication;
using ProjectCore.Domain.Errors;
using ProjectCore.Presentation.API.Middleware;
using ProjectCore.Presentation.API.Models.Responses;
using ProjectCore.Presentation.API.Permissions;
using ProjectCore.Presentation.API.Security;
using Prometheus;
using Serilog;
using Serilog.Sinks.Grafana.Loki;

// Load .env file if exists
Env.Load();

// ========== Serilog Bootstrap ==========
Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

Log.Information("Starting up application...");

// ========== CLI mode: write the error-code lookup table ==========
//   dotnet run --project ProjectCore.Presentation.API -- export-error-codes --out ../docs/error-codes.md
if (args.Length > 0 && args[0] == "export-error-codes")
{
    var problems = ErrorCatalog.Validate();
    if (problems.Count > 0)
    {
        Console.Error.WriteLine("Error catalog is invalid: " + string.Join(" ", problems));
        return 1;
    }
    var o = Array.IndexOf(args, "--out");
    var outPath = Path.GetFullPath(o >= 0 && o + 1 < args.Length ? args[o + 1] : "error-codes.md", Environment.CurrentDirectory);
    await File.WriteAllTextAsync(outPath, ProjectCore.Presentation.API.Errors.ErrorCodesDocument.Build());
    Console.WriteLine($"Wrote {outPath}");
    return 0;
}

// ========== CLI mode: import the legacy WordPress export ==========
//   dotnet run --project ProjectCore.Presentation.API -- import-legacy --source <path to data-export>
var importMode = args.Length > 0 && args[0] == "import-legacy";
string? importSource = null;
if (importMode)
{
    var i = Array.IndexOf(args, "--source");
    importSource = i >= 0 && i + 1 < args.Length ? args[i + 1] : null;
    if (importSource is null)
    {
        Console.Error.WriteLine("Usage: import-legacy --source <path to data-export folder>");
        return 1;
    }
}

// ========== CLI mode: migrate legacy Project/Design posts into Projects ==========
//   dotnet run --project ProjectCore.Presentation.API -- migrate-projects --dry-run|--apply|--verify
var migrateProjectsMode = args.Length > 0 && args[0] == "migrate-projects";
MigrateProjectsMode? migrateProjectsAction = null;
if (migrateProjectsMode)
{
    var modeArg = args.Length > 1 ? args[1] : null;
    migrateProjectsAction = modeArg switch
    {
        "--dry-run" => MigrateProjectsMode.DryRun,
        "--apply" => MigrateProjectsMode.Apply,
        "--verify" => MigrateProjectsMode.Verify,
        _ => null,
    };
    if (migrateProjectsAction is null)
    {
        Console.Error.WriteLine("Usage: migrate-projects <--dry-run|--apply|--verify>");
        return 1;
    }
}

var builder = WebApplication.CreateBuilder((importMode || migrateProjectsMode) ? [] : args);

// ========== Serilog (full config: Console + File + Loki) ==========
builder.Host.UseSerilog((context, services, cfg) =>
{
    cfg .ReadFrom.Configuration(context.Configuration)
        .ReadFrom.Services(services)
        .Enrich.FromLogContext()
        .Enrich.WithProperty("Application", "ProjectCore.API")
        .Enrich.WithProperty("Environment", context.HostingEnvironment.EnvironmentName);

    // Ensure stdout logging works in containers where appsettings.json is not present (e.g. Render / Cloud Run).
    if (!context.Configuration.GetSection("Serilog:WriteTo").GetChildren().Any())
    {
        cfg.WriteTo.Console(outputTemplate: "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj}{NewLine}{Exception}");
    }

    // Push logs to Grafana Loki when configured (docker / production)
    var lokiUri = context.Configuration["Loki:Uri"];
    if (!string.IsNullOrEmpty(lokiUri))
    {
        cfg.WriteTo.GrafanaLoki(
            lokiUri,
            labels:              [new LokiLabel { Key = "app",         Value = "projectcore-api" },
                                  new LokiLabel { Key = "environment", Value = context.HostingEnvironment.EnvironmentName }],
            propertiesAsLabels:  ["Level", "SourceContext"]);

        Log.Information("Loki sink registered. Uri={LokiUri}", lokiUri);
    }
});

// ========== Controllers ==========
builder.Services.AddControllers(options =>
    {
        // Every [Authorize] action also requires the permission CONTROLLER.ACTION (see Permissions/).
        options.Filters.Add<PermissionAuthorizationFilter>();
        // Vietnamese validation messages with error codes (Validation/ValidationMessages.cs).
        ProjectCore.Presentation.API.Validation.ValidationMessages.Configure(options);
    })
    // Enums as names in JSON ("Published", "News"); numbers are still accepted on input.
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter()))
    .ConfigureApiBehaviorOptions(options =>
    {
        // Field-level Vietnamese errors: { errorCode: 1001, errors: [{ field, code, message }] }
        options.InvalidModelStateResponseFactory = context =>
            new Microsoft.AspNetCore.Mvc.BadRequestObjectResult(
                ProjectCore.Presentation.API.Validation.ValidationMessages.ToResponse(context.ModelState));
    });

// ========== Swagger/OpenAPI ==========
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title       = "ProjectCore API",
        Version     = "v1",
        Description = "API for ProjectCore - User & Role Management"
    });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name        = "Authorization",
        Type        = SecuritySchemeType.Http,
        Scheme      = "Bearer",
        BearerFormat = "JWT",
        In          = ParameterLocation.Header,
        Description = "Enter your JWT token"
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

// ========== JWT Authentication ==========
var jwtSettings = builder.Configuration.GetSection("JwtSettings");
builder.Services.Configure<JwtSettings>(jwtSettings);

var secretKey = jwtSettings["SecretKey"]!;
var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme    = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer           = true,
        ValidateAudience         = true,
        ValidateLifetime         = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer              = jwtSettings["Issuer"],
        ValidAudience            = jwtSettings["Audience"],
        IssuerSigningKey         = key,
        ClockSkew                = TimeSpan.Zero
    };
    // 401/403 produced by [Authorize] use the same envelope as every other error.
    options.Events = new JwtBearerEvents
    {
        OnChallenge = async context =>
        {
            context.HandleResponse();
            if (context.Response.HasStarted) return;
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsJsonAsync(ApiResponse.Fail(ErrorCodes.Auth.Unauthenticated));
        },
        OnForbidden = async context =>
        {
            if (context.Response.HasStarted) return;
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            await context.Response.WriteAsJsonAsync(ApiResponse.Fail(ErrorCodes.Auth.PermissionDenied,
                "Bạn không có quyền thực hiện thao tác này."));
        },
    };
});

builder.Services.AddAuthorization();
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ProjectCore.Application.Interfaces.ICurrentUserContext, HttpCurrentUserContext>();

// ========== Forwarded Headers (reverse proxy: Cloud Run / Render / Nginx / Azure) ==========
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    // Cloud proxies sit on dynamic internal IPs, so clear the loopback-only defaults.
    options.KnownNetworks.Clear();
    options.KnownProxies.Clear();
});

// ========== CORS ==========
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>()
    ?.Select(o => o.Trim().TrimEnd('/'))
    .Where(o => !string.IsNullOrEmpty(o))
    .Distinct(StringComparer.OrdinalIgnoreCase)
    .ToArray();

if (allowedOrigins is null or { Length: 0 })
{
    if (!builder.Environment.IsDevelopment())
        Log.Warning("Cors:AllowedOrigins is not configured — falling back to localhost:3000 only. Production frontend calls will be blocked.");
    allowedOrigins = ["http://localhost:3000", "https://localhost:3000"];
}

builder.Services.AddCors(options =>
{
    options.AddPolicy("NextJs", policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials());
});

// ========== OpenTelemetry — Tracing → Grafana Tempo ==========
var otlpEndpoint = builder.Configuration["Otel:Endpoint"];

builder.Services.AddOpenTelemetry()
    .ConfigureResource(r => r.AddService(
        serviceName:    "ProjectCore.API",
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

// ========== Application & Infrastructure DI ==========
builder.Services.AddInfrastructure(builder.Configuration, builder.Environment.ContentRootPath);
builder.Services.AddApplication();

// ========== API-specific services ==========
builder.Services.AddScoped<IJwtTokenService, JwtTokenService>();
builder.Services.AddScoped<IPermissionScanner, ApiPermissionScanner>();

// ========== Rate limiting (public write endpoints, per client IP) ==========
ClientFingerprint.Configure(secretKey);
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, ct) =>
    {
        await context.HttpContext.Response.WriteAsJsonAsync(ApiResponse.Fail(ErrorCodes.Common.TooManyRequests), ct);
    };
    options.AddPolicy(RateLimitPolicies.ContactForm, http => RateLimitPartition.GetFixedWindowLimiter(
        ClientFingerprint.ClientIp(http),
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(10), QueueLimit = 0 }));
    options.AddPolicy(RateLimitPolicies.Counter, http => RateLimitPartition.GetFixedWindowLimiter(
        ClientFingerprint.ClientIp(http),
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 60, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    options.AddPolicy(RateLimitPolicies.AuthLogin, http => RateLimitPartition.GetFixedWindowLimiter(
        ClientFingerprint.ClientIp(http),
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(5), QueueLimit = 0 }));
    options.AddPolicy(RateLimitPolicies.AuthPasswordReset, http => RateLimitPartition.GetFixedWindowLimiter(
        ClientFingerprint.ClientIp(http),
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(15), QueueLimit = 0 }));
});

// The error catalog must be consistent (unique codes inside each module range) — fail fast otherwise.
var catalogProblems = ErrorCatalog.Validate();
if (catalogProblems.Count > 0)
    throw new InvalidOperationException("Error catalog is invalid: " + string.Join(" ", catalogProblems));

var app = builder.Build();

// ========== Database migration (auto, DatabaseMigration:RunOnStartup) ==========
// Applies pending EF Core migrations before seeding / importing. Fails fast: the API cannot run on an outdated schema.
// Skip auto-migration during read-only CLI modes (--dry-run, --verify) so they never mutate schema.
var skipStartupMigration = migrateProjectsMode && migrateProjectsAction is MigrateProjectsMode.DryRun or MigrateProjectsMode.Verify;
if (!skipStartupMigration && builder.Configuration.GetValue("DatabaseMigration:RunOnStartup", false))
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    try
    {
        var pending = (await db.Database.GetPendingMigrationsAsync()).ToList();
        Log.Information("Database migration: {Count} pending migration(s) {Migrations}", pending.Count, pending);
        await db.Database.MigrateAsync();
        Log.Information("Database migration completed.");
    }
    catch (Exception ex)
    {
        Log.Fatal(ex, "Database migration FAILED on startup");
        await Log.CloseAndFlushAsync();
        return 1;
    }
}
else
{
    Log.Information("Database migration on startup is disabled (DatabaseMigration:RunOnStartup=false).");
}

if (importMode)
{
    using var scope = app.Services.CreateScope();
    var mediator = scope.ServiceProvider.GetRequiredService<IMediator>();
    ImportLegacyContentResult result;
    try
    {
        result = await mediator.Send(new ImportLegacyContentCommand { SourceDirectory = Path.GetFullPath(importSource!, Environment.CurrentDirectory) });
    }
    catch (Exception ex)
    {
        Console.Error.WriteLine("Legacy import FAILED: " + ex.Message);
        Log.Error(ex, "Legacy import failed");
        await Log.CloseAndFlushAsync();
        return 1;
    }
    Console.WriteLine("Legacy import finished (created / skipped):");
    foreach (var (section, (created, skipped)) in result.Counts)
        Console.WriteLine($"  {section,-22} {created,5} / {skipped,5}");
    Console.WriteLine($"Warnings: {result.Warnings.Count}");
    foreach (var warning in result.Warnings) Console.WriteLine("  - " + warning);
    await Log.CloseAndFlushAsync();
    return 0;
}

if (migrateProjectsMode)
{
    using var scope = app.Services.CreateScope();
    var mediator = scope.ServiceProvider.GetRequiredService<IMediator>();
    MigrateProjectsResult result;
    try
    {
        result = await mediator.Send(new MigrateProjectsCommand { Mode = migrateProjectsAction!.Value });
    }
    catch (Exception ex)
    {
        Console.Error.WriteLine("Project migration FAILED: " + ex.Message);
        Log.Error(ex, "Project migration failed");
        await Log.CloseAndFlushAsync();
        return 1;
    }

    Console.WriteLine($"Project migration ({result.Mode}):");
    Console.WriteLine($"  Source rows:         {result.SourceCount}");
    Console.WriteLine($"  Already migrated:    {result.AlreadyMigratedCount}");
    Console.WriteLine($"  Created / ToCreate:  {result.CreatedCount}");
    Console.WriteLine($"  Skipped:             {result.SkippedCount}");
    Console.WriteLine($"  Slug links:          {result.LegacySlugLinksCount}");
    Console.WriteLine($"  Category links:      {result.LegacyCategoryLinksCount}");
    Console.WriteLine($"  Verified:            {result.VerifiedCount}");
    Console.WriteLine($"  Conflicts:           {result.Conflicts.Count}");
    foreach (var c in result.Conflicts)
        Console.WriteLine($"  [CONFLICT] source={c.SourcePostId} slug={c.SourceSlug} target={c.ConflictingProjectId} reason={c.Reason}");
    Console.WriteLine($"  Missing IDs:         {result.MissingSourceIds.Count}");
    foreach (var id in result.MissingSourceIds)
        Console.WriteLine($"  [MISSING]  source={id}");
    Console.WriteLine($"  Mismatches:          {result.Mismatches.Count}");
    foreach (var m in result.Mismatches)
        Console.WriteLine($"  [MISMATCH] source={m.SourcePostId} slug={m.SourceSlug} field={m.Field} detail={m.Detail}");

    await Log.CloseAndFlushAsync();
    return result.IsClean ? 0 : 1;
}

// ========== Seed Data ==========
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        Log.Information("Resolving SeedDataHandler from DI...");
        var seedDataHandler = services.GetRequiredService<SeedDataHandler>();
        await seedDataHandler.SeedAsync();
    }
    catch (Exception ex)
    {
        Log.Fatal(ex, "Seed data FAILED on startup");
    }
}

// ========== Middleware Pipeline ==========
// Must run first so Request.Scheme and RemoteIpAddress reflect X-Forwarded-Proto/For behind a reverse proxy.
app.UseForwardedHeaders();

app.UseSerilogRequestLogging(o =>
{
    o.EnrichDiagnosticContext = (diag, http) =>
    {
        diag.Set("RequestHost",   http.Request.Host.Value);
        diag.Set("RequestScheme", http.Request.Scheme);
        diag.Set("UserAgent",     http.Request.Headers.UserAgent.ToString());
    };
});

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
app.UseCors("NextJs");
app.UseMiddleware<ExceptionMiddleware>();

// ========== Uploaded media: /uploads/... ==========
if (app.Services.GetService<LocalFileStorage>() is { } localStorage)
{
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new PhysicalFileProvider(localStorage.RootPath),
        RequestPath = "/uploads",
        OnPrepareResponse = ctx =>
        {
            ctx.Context.Response.Headers["X-Content-Type-Options"] = "nosniff";
            ctx.Context.Response.Headers.CacheControl = "public, max-age=2592000";
        },
    });
}
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

// ========== Prometheus metrics endpoint ==========
// Exposes /metrics for Prometheus scraping.
// Place after auth so /metrics is accessible without JWT (standard practice).
app.UseHttpMetrics();
app.MapMetrics();          // GET /metrics

// When using Cloudflare R2 / S3, redirect legacy /uploads/... URLs (e.g. inside imported ContentHtml) to the public CDN URL.
if (app.Services.GetService<S3FileStorage>() is { } s3Storage)
{
    app.MapMethods("/uploads/{**path}", ["GET", "HEAD"], (string path) =>
        Results.Redirect(s3Storage.PublicBaseUrl + path.TrimStart('/'), permanent: false));
}

app.MapControllers();

app.Run();
return 0;
public partial class Program;
