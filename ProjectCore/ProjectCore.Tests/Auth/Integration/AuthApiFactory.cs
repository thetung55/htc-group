using System.Collections.Concurrent;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using ProjectCore.Application.Interfaces;
using OpenTelemetry.Trace;
using ProjectCore.Infrastructure.Mailing;
using ProjectCore.Tests.Observability;
using Serilog.Core;
using Testcontainers.PostgreSql;

namespace ProjectCore.Tests.Auth.Integration;

/// <summary>
/// The real API (all middleware, EF Core, migrations, seeding) on a throw-away PostgreSQL 16 container.
/// Emails are captured instead of sent. Needs Docker (GitHub ubuntu runners have it).
/// </summary>
public sealed class AuthApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string AdminUser = "admin";
    public const string AdminPassword = "Admin@Test2026";

    private readonly PostgreSqlContainer _db = new PostgreSqlBuilder()
        .WithImage("postgres:16-alpine")
        .WithDatabase("authtest")
        .WithUsername("test")
        .WithPassword("test")
        .Build();

    private readonly string _uploads = Path.Combine(Path.GetTempPath(), "projectcore-tests-" + Guid.NewGuid().ToString("N"));

    public CapturingEmailTransport Emails { get; } = new();
    public CapturedLogs Logs { get; } = new();
    public CapturedSpans Spans { get; } = new();

    public async Task InitializeAsync()
    {
        await _db.StartAsync();

        // Program.cs reads configuration while building, before test hooks run: pass it through the environment.
        var env = new Dictionary<string, string?>
        {
            ["DATABASE_URL"] = null,
            ["ConnectionStrings__DefaultConnection"] = _db.GetConnectionString(),
            ["DatabaseMigration__RunOnStartup"] = "true",
            ["JwtSettings__SecretKey"] = "integration-tests-secret-key-at-least-32-chars!",
            ["JwtSettings__Issuer"] = "ProjectCore.Tests",
            ["JwtSettings__Audience"] = "ProjectCore.Tests",
            ["JwtSettings__AccessTokenExpirationMinutes"] = "15",
            ["JwtSettings__RefreshTokenExpirationDays"] = "7",
            ["AdminSeed__UserName"] = AdminUser,
            ["AdminSeed__Email"] = "admin@tests.local",
            ["AdminSeed__Password"] = AdminPassword,
            ["ADMIN_USERNAME"] = null,
            ["ADMIN_EMAIL"] = null,
            ["ADMIN_PASSWORD"] = null,
            ["AuthFlow__AppName"] = "ProjectCore Tests",
            ["AuthFlow__RegistrationEnabled"] = "true",
            ["AuthFlow__DefaultRoleName"] = "USER",
            ["AuthFlow__ResetPasswordUrl"] = "https://fe.test/reset-password",
            ["AuthFlow__ResetEmailCooldownSeconds"] = "0",
            ["Smtp__Host"] = "",
            ["STORAGE_PROVIDER"] = null,
            ["Storage__Provider"] = "Local",
            ["Storage__UploadsPath"] = _uploads,
            ["Loki__Uri"] = "",
            ["Otel__Endpoint"] = "",
        };
        foreach (var (k, v) in env) Environment.SetEnvironmentVariable(k, v);

        _ = Server; // start the host now: migrations + seeding
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IEmailTransport>();
            services.AddSingleton<IEmailTransport>(Emails);
            services.AddSingleton<ILogEventSink>(Logs);
            services.ConfigureOpenTelemetryTracerProvider(tracing => tracing.AddProcessor(Spans));
        });
    }

    /// <summary>A client whose requests come from their own IP (X-Forwarded-For), so rate limits do not leak between tests.</summary>
    public HttpClient ClientFromNewIp()
    {
        var client = CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var b = Random.Shared.Next(1, 255);
        var c = Random.Shared.Next(1, 255);
        var d = Random.Shared.Next(1, 255);
        client.DefaultRequestHeaders.Add("X-Forwarded-For", $"10.{b}.{c}.{d}");
        return client;
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        await DisposeAsync();
        await _db.DisposeAsync();
        try { Directory.Delete(_uploads, recursive: true); } catch { /* best effort */ }
    }
}

/// <summary>Collects every email the API delivers, so tests can read the reset link.</summary>
public sealed class CapturingEmailTransport : IEmailTransport
{
    private readonly ConcurrentQueue<EmailMessage> _sent = new();

    public IReadOnlyCollection<EmailMessage> Sent => _sent;

    public Task DeliverAsync(EmailMessage message, CancellationToken cancellationToken)
    {
        _sent.Enqueue(message);
        return Task.CompletedTask;
    }

    /// <summary>Waits for the background dispatcher to deliver a matching email.</summary>
    public async Task<EmailMessage> WaitForAsync(Func<EmailMessage, bool> match, TimeSpan? timeout = null)
    {
        var deadline = DateTime.UtcNow + (timeout ?? TimeSpan.FromSeconds(10));
        while (DateTime.UtcNow < deadline)
        {
            var found = _sent.FirstOrDefault(match);
            if (found is not null) return found;
            await Task.Delay(50);
        }
        throw new TimeoutException("Expected email was not delivered.");
    }
}

[CollectionDefinition(Name)]
public sealed class AuthApiCollection : ICollectionFixture<AuthApiFactory>
{
    public const string Name = "Auth API (PostgreSQL container)";
}
