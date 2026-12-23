using System.Net;
using System.Security.Cryptography;
using System.Text;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.UseCases.Content.FacebookPosts;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Infrastructure.Services;

namespace ProjectCore.Tests.Content;

public sealed class FacebookPostTests
{
    private const string PageId = "111";

    private static FacebookPost Post(string? message, bool video = false)
        => new(message, new DateTime(2026, 12, 19, 18, 0, 0, DateTimeKind.Utc), "https://www.facebook.com/111/posts/222", [], video);

    private static IReadOnlyList<string> Read(string value, string entryId = PageId)
        => FacebookWebhookPayload.ReadNewPagePostIds(Encoding.UTF8.GetBytes(
            $$"""{"object":"page","entry":[{"id":"{{entryId}}","time":1,"changes":[{"field":"feed","value":{{value}}}]}]}"""), PageId);

    [Theory]
    [InlineData("""{"from":{"id":"111"},"item":"status","verb":"add","post_id":"111_222","published":1}""", true)]
    [InlineData("""{"from":{"id":"111"},"item":"photo","verb":"add","post_id":"111_222"}""", true)]
    [InlineData("""{"from":{"id":"111"},"item":"status","verb":"add","post_id":"111_222","published":0}""", false)]
    [InlineData("""{"from":{"id":"111"},"item":"status","verb":"edited","post_id":"111_222","published":1}""", false)]
    [InlineData("""{"from":{"id":"111"},"item":"comment","verb":"add","post_id":"111_222"}""", false)]
    [InlineData("""{"from":{"id":"999"},"item":"post","verb":"add","post_id":"111_222"}""", false)]
    [InlineData("""{"item":"post","verb":"add","post_id":"111_222"}""", false)]
    public void Only_new_published_posts_of_the_page_are_read(string value, bool accepted)
        => Assert.Equal(accepted ? ["111_222"] : [], Read(value));

    [Fact]
    public void Events_of_another_page_are_ignored()
        => Assert.Empty(Read("""{"from":{"id":"111"},"item":"status","verb":"add","post_id":"111_222"}""", entryId: "999"));

    [Fact]
    public void Signature_must_match_the_exact_body()
    {
        var body = Encoding.UTF8.GetBytes("{\"a\":\"\\u00e4\"}");
        var signature = "sha256=" + Convert.ToHexStringLower(HMACSHA256.HashData(Encoding.UTF8.GetBytes("secret"), body));

        Assert.True(FacebookWebhookPayload.IsSignatureValid(body, signature, "secret"));
        Assert.False(FacebookWebhookPayload.IsSignatureValid(body, signature, "other"));
        Assert.False(FacebookWebhookPayload.IsSignatureValid([.. body, 32], signature, "secret"));
        Assert.False(FacebookWebhookPayload.IsSignatureValid(body, null, "secret"));
        Assert.False(FacebookWebhookPayload.IsSignatureValid(body, "sha256=xyz", "secret"));
    }

    [Theory]
    [InlineData("\n🔥🔥\n  Khai trương nhà hàng 🎉\nDòng hai", "Khai trương nhà hàng 🎉")]
    [InlineData("𝐊𝐡𝐚𝐢 𝐭𝐫𝐮̛𝐨̛𝐧𝐠", "Khai trương")]
    // 18:00 UTC is already the next day in Vietnam.
    [InlineData("🔥", "Bài viết Facebook 20/12/2026")]
    [InlineData(null, "Bài viết Facebook 20/12/2026")]
    public void Title_is_the_first_line_with_text(string? message, string expected)
        => Assert.Equal(expected, FacebookPostFormatter.Title(Post(message)));

    [Theory]
    [InlineData("🔥🔥\nKhai trương", true)]
    [InlineData("𝐊𝐡𝐚𝐢", true)]
    [InlineData("🔥 🎉\n  ", false)]
    [InlineData(null, false)]
    public void Post_has_text_only_when_its_title_is_not_made_up(string? message, bool expected)
        => Assert.Equal(expected, FacebookPostFormatter.HasText(Post(message)));

    [Fact]
    public void Long_title_is_cut_between_words()
    {
        var title = FacebookPostFormatter.Title(Post(string.Join(' ', Enumerable.Repeat("thiết", 100))));

        Assert.True(title.Length <= ProjectCore.Domain.Entities.Content.Post.TitleMaxLength);
        Assert.EndsWith("thiết…", title);
    }

    [Fact]
    public void Html_is_encoded_and_contains_images_and_video_link()
    {
        var html = FacebookPostFormatter.Html(Post("A <script>\r\nB\r\n\r\nC", video: true), ["/uploads/1.jpg"]);

        Assert.Equal("<p>A &lt;script&gt;<br>B</p><p>C</p><p><img src=\"/uploads/1.jpg\" alt=\"\"></p>"
                     + "<p><a href=\"https://www.facebook.com/111/posts/222\">Xem video trên Facebook</a></p>", html);
        Assert.DoesNotContain("Xem video", FacebookPostFormatter.Html(Post("A"), []));
    }

    [Fact]
    public void Failed_import_is_retried_then_given_up()
    {
        var now = new DateTime(2026, 12, 20, 0, 0, 0, DateTimeKind.Utc);
        var import = new FacebookPostImport(Guid.NewGuid(), "111_222", now);

        import.RecordFailure(new string('x', 2000), now);
        Assert.Equal(FacebookImportStatus.Pending, import.Status);
        Assert.Equal(now.AddMinutes(1), import.NextAttemptAt);
        Assert.Equal(FacebookPostImport.LastErrorMaxLength, import.LastError!.Length);

        while (!import.IsLastAttempt) import.RecordFailure("x", now);
        Assert.Equal(FacebookImportStatus.Pending, import.Status);
        import.RecordFailure("x", now);
        Assert.Equal(FacebookImportStatus.Failed, import.Status);
    }

    private sealed class FakeHttp(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
            => Task.FromResult(respond(request));
    }

    private static FacebookGraphClient Client(Func<HttpRequestMessage, HttpResponseMessage> respond)
        => new(new HttpClient(new FakeHttp(respond)), new FacebookOptions { AppSecret = "secret", PageAccessToken = "page-token" });

    private static HttpResponseMessage Json(string json, HttpStatusCode status = HttpStatusCode.OK)
        => new(status) { Content = new StringContent(json, Encoding.UTF8, "application/json") };

    [Fact]
    public async Task Graph_client_reads_album_photos_once_and_keeps_token_out_of_the_url()
    {
        HttpRequestMessage? sent = null;
        var client = Client(request =>
        {
            sent = request;
            return Json("""
                {"message":"Hi","created_time":"2026-12-20T03:04:05+0000","permalink_url":"https://fb/p","full_picture":"https://cdn/1",
                 "attachments":{"data":[{"media_type":"album","media":{"image":{"src":"https://cdn/1"}},"subattachments":{"data":[
                   {"media_type":"photo","media":{"image":{"src":"https://cdn/1"}}},
                   {"media_type":"video","media":{"image":{"src":"https://cdn/2"}}}]}}]}}
                """);
        });

        var post = await client.GetPostAsync("111_222");

        Assert.Equal(["https://cdn/1", "https://cdn/2"], post.ImageUrls);
        Assert.True(post.HasVideo);
        Assert.Equal(new DateTime(2026, 12, 20, 3, 4, 5, DateTimeKind.Utc), post.CreatedAtUtc);
        Assert.Equal("page-token", sent!.Headers.Authorization!.Parameter);
        Assert.StartsWith("https://graph.facebook.com/v27.0/111_222?", sent.RequestUri!.ToString());
        Assert.DoesNotContain("page-token", sent.RequestUri.ToString());
    }

    [Fact]
    public async Task Graph_error_message_is_reported()
    {
        var client = Client(_ => Json("""{"error":{"code":190,"message":"Token expired"}}""", HttpStatusCode.BadRequest));

        var ex = await Assert.ThrowsAsync<HttpRequestException>(() => client.GetPostAsync("111_222"));

        Assert.Contains("code 190, Token expired", ex.Message);
    }

    [Fact]
    public async Task Only_https_images_are_downloaded()
    {
        var client = Client(request => new HttpResponseMessage
        {
            Content = new ByteArrayContent([1, 2]) { Headers = { ContentType = new(request.RequestUri!.AbsolutePath == "/jpg" ? "image/jpeg" : "text/html") } },
        });

        Assert.Equal(".jpg", (await client.DownloadImageAsync("https://cdn/jpg"))!.Extension);
        Assert.Null(await client.DownloadImageAsync("https://cdn/html"));
        Assert.Null(await client.DownloadImageAsync("http://cdn/jpg"));
    }
}
