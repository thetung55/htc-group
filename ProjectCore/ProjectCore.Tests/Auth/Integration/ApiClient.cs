using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json.Nodes;

namespace ProjectCore.Tests.Auth.Integration;

/// <summary>An API answer: HTTP status + the ApiResponse body.</summary>
public sealed record ApiResult(HttpStatusCode Status, JsonNode? Body)
{
    public JsonNode? Data => Body?["data"];
    public int? ErrorCode => Body?["errorCode"]?.GetValue<int?>();
    public string? Message => Body?["message"]?.GetValue<string>();
    public IReadOnlyList<string> ErrorFields =>
        Body?["errors"]?.AsArray().Select(e => e?["field"]?.GetValue<string>() ?? "").ToList() ?? [];
    public string AccessToken => Data!["accessToken"]!.GetValue<string>();
    public string RefreshToken => Data!["refreshToken"]!.GetValue<string>();
}

public static class ApiClientExtensions
{
    public static async Task<ApiResult> SendJsonAsync(this HttpClient client, HttpMethod method, string url, object? body = null, string? token = null)
    {
        using var request = new HttpRequestMessage(method, url);
        if (body is not null) request.Content = JsonContent.Create(body);
        if (token is not null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        using var response = await client.SendAsync(request);
        var text = await response.Content.ReadAsStringAsync();
        return new ApiResult(response.StatusCode, string.IsNullOrWhiteSpace(text) ? null : JsonNode.Parse(text));
    }

    public static Task<ApiResult> PostApiAsync(this HttpClient c, string url, object? body = null, string? token = null)
        => c.SendJsonAsync(HttpMethod.Post, url, body, token);
    public static Task<ApiResult> PutApiAsync(this HttpClient c, string url, object? body = null, string? token = null)
        => c.SendJsonAsync(HttpMethod.Put, url, body, token);
    public static Task<ApiResult> PatchApiAsync(this HttpClient c, string url, object? body = null, string? token = null)
        => c.SendJsonAsync(HttpMethod.Patch, url, body, token);
    public static Task<ApiResult> DeleteApiAsync(this HttpClient c, string url, string? token = null)
        => c.SendJsonAsync(HttpMethod.Delete, url, null, token);
    public static Task<ApiResult> GetApiAsync(this HttpClient c, string url, string? token = null)
        => c.SendJsonAsync(HttpMethod.Get, url, null, token);
}
