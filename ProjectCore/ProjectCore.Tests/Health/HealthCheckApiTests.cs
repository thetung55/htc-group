using System.Net;
using System.Text.Json;
using ProjectCore.Tests.Auth.Integration;

namespace ProjectCore.Tests.Health;

[Collection(AuthApiCollection.Name)]
public sealed class HealthCheckApiTests(AuthApiFactory factory)
{
    private readonly HttpClient _client = factory.ClientFromNewIp();

    [Fact]
    public async Task Health_endpoint_is_anonymous_and_reports_healthy_postgresql()
    {
        var response = await _client.GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var root = doc.RootElement;
        Assert.Equal("Healthy", root.GetProperty("status").GetString());
        Assert.Equal("Healthy", root.GetProperty("checks").GetProperty("postgresql").GetProperty("status").GetString());
    }
}
