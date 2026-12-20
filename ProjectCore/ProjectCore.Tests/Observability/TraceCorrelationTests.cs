using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using ProjectCore.Application.Diagnostics;
using ProjectCore.Presentation.API.Middleware;
using ProjectCore.Tests.Auth.Integration;
using Serilog.Events;

namespace ProjectCore.Tests.Observability;

[Collection(AuthApiCollection.Name)]
public sealed class TraceCorrelationTests(AuthApiFactory factory)
{
    private const string WrongPassword = "Wrong-Password!777";

    private readonly HttpClient _client = factory.ClientFromNewIp();

    private async Task<string> AdminTokenAsync() => (await _client.PostApiAsync("/api/auth/login", new
    {
        userNameOrEmail = AuthApiFactory.AdminUser,
        password = AuthApiFactory.AdminPassword,
    })).AccessToken;

    /// <summary>The request log and the server span are written just after the client gets the response.</summary>
    private static async Task WaitUntilAsync(Func<bool> condition)
    {
        var deadline = DateTime.UtcNow.AddSeconds(10);
        while (!condition() && DateTime.UtcNow < deadline) await Task.Delay(20);
        Assert.True(condition(), "Expected telemetry was not recorded.");
    }

    private static string AllText(LogEvent e)
        => e.RenderMessage() + string.Concat(e.Properties.Select(p => p.Value.ToString())) + e.Exception;

    [Fact]
    public async Task Failed_request_shares_one_trace_id_across_response_logs_sql_and_audit()
    {
        using var response = await _client.PostAsJsonAsync("/api/auth/login", new
        {
            userNameOrEmail = AuthApiFactory.AdminUser,
            password = WrongPassword,
        });
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        var body = JsonNode.Parse(await response.Content.ReadAsStringAsync())!;

        var traceId = body["traceId"]!.GetValue<string>();
        Assert.Matches("^[0-9a-f]{32}$", traceId);
        Assert.Equal(traceId, Assert.Single(response.Headers.GetValues("X-Trace-Id")));

        await WaitUntilAsync(() => factory.Spans.OfTrace(traceId).Any(s => s.Kind == ActivityKind.Server)
            && factory.Logs.OfTrace(traceId).Any(e => e.Properties.ContainsKey("RequestPath") && e.Properties.ContainsKey("Elapsed")));
        var spans = factory.Spans.OfTrace(traceId);
        Assert.Contains(spans, s => s.Source.Name == "Npgsql");

        var audit = await _client.GetApiAsync($"/api/admin/audit-logs?traceId={traceId}", await AdminTokenAsync());
        Assert.Equal("LoginFailed", Assert.Single(audit.Data!["items"]!.AsArray())!["action"]!.GetValue<string>());

        Assert.All(factory.Logs.OfTrace(traceId), e => Assert.DoesNotContain(WrongPassword, AllText(e)));
        Assert.All(spans, s => Assert.DoesNotContain(s.TagObjects, t => t.Value?.ToString()?.Contains(WrongPassword) == true));
    }

    [Fact]
    public async Task Rejections_outside_the_exception_middleware_carry_the_trace_id()
    {
        var unauthenticated = await _client.GetApiAsync("/api/admin/audit-logs");
        Assert.Equal(HttpStatusCode.Unauthorized, unauthenticated.Status);
        Assert.NotNull(unauthenticated.Body!["traceId"]);

        var invalid = await _client.PostApiAsync("/api/auth/login", new { });
        Assert.Equal(HttpStatusCode.BadRequest, invalid.Status);
        Assert.NotNull(invalid.Body!["traceId"]);
    }

    [Fact]
    public async Task Successful_response_has_the_id_in_the_header_only_and_the_log_names_the_user()
    {
        var token = await AdminTokenAsync();
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/admin/audit-logs");
        request.Headers.Authorization = new("Bearer", token);
        request.Headers.Add("Origin", "http://localhost:3000");
        using var response = await _client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("X-Trace-Id", response.Headers.GetValues("Access-Control-Expose-Headers"));
        Assert.Null(JsonNode.Parse(await response.Content.ReadAsStringAsync())!["traceId"]);

        var traceId = Assert.Single(response.Headers.GetValues("X-Trace-Id"));
        await WaitUntilAsync(() => factory.Logs.OfTrace(traceId).Any(e =>
            e.Properties.TryGetValue("UserName", out var v) && v is ScalarValue { Value: AuthApiFactory.AdminUser }));
        Assert.All(factory.Logs.OfTrace(traceId), e => Assert.DoesNotContain(token, AllText(e)));
    }

    [Fact]
    public async Task Server_error_returns_the_trace_id()
    {
        using var activity = new Activity("request").Start();
        var context = new DefaultHttpContext { Response = { Body = new MemoryStream() } };
        var middleware = new ExceptionMiddleware(_ => throw new InvalidOperationException("boom"), NullLogger<ExceptionMiddleware>.Instance);

        await middleware.InvokeAsync(context);

        context.Response.Body.Position = 0;
        var body = JsonNode.Parse(await new StreamReader(context.Response.Body).ReadToEndAsync())!;
        Assert.Equal(500, context.Response.StatusCode);
        Assert.Equal(activity.TraceId.ToString(), body["traceId"]!.GetValue<string>());
    }

    [Fact]
    public async Task Probes_are_neither_traced_nor_logged()
    {
        using var response = await _client.GetAsync("/health");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        // Order marker: once this later request is recorded, the probe would have been too.
        using var marker = await _client.GetAsync("/api/auth/me");
        var markerId = Assert.Single(marker.Headers.GetValues("X-Trace-Id"));
        await WaitUntilAsync(() => factory.Spans.OfTrace(markerId).Count > 0 && factory.Logs.OfTrace(markerId).Count > 0);

        var probeId = Assert.Single(response.Headers.GetValues("X-Trace-Id"));
        Assert.Empty(factory.Spans.OfTrace(probeId));
        Assert.DoesNotContain(factory.Logs.OfTrace(probeId), e => e.Properties.ContainsKey("Elapsed"));
    }

    [Fact]
    public void Startup_seed_is_traced_with_its_sql()
    {
        // Other tests may start more hosts; the first seed is the one of this factory.
        var seed = factory.Spans.All.First(s => s.OperationName == "StartupSeed");
        Assert.Contains(factory.Spans.OfTrace(seed.TraceId.ToString()), s => s.Source.Name == "Npgsql");
        Assert.NotEmpty(factory.Logs.OfTrace(seed.TraceId.ToString()));
    }

    [Fact]
    public async Task Outgoing_calls_are_traced_inside_a_job_only_and_query_secrets_are_redacted()
    {
        const string secret = "outgoing-secret-123";
        using var http = new HttpClient();
        Task CallAsync(string host) => Assert.ThrowsAnyAsync<HttpRequestException>(
            () => http.GetAsync($"http://127.0.0.1:1/{host}?access_token={secret}"));

        await CallAsync("orphan");
        string traceId;
        using (var job = AppTracing.Start("TestJob"))
        {
            Assert.NotNull(job);
            traceId = job.TraceId.ToString();
            await CallAsync("in-job");
        }

        var spans = factory.Spans.OfTrace(traceId);
        var call = Assert.Single(spans, s => s.Kind == ActivityKind.Client);
        Assert.Contains("in-job", call.GetTagItem("url.full")?.ToString());
        Assert.DoesNotContain(factory.Spans.All, s => s.TagObjects.Any(t => t.Value?.ToString()?.Contains("orphan") == true));
        Assert.DoesNotContain(factory.Spans.All, s => s.TagObjects.Any(t => t.Value?.ToString()?.Contains(secret) == true));
    }
}
