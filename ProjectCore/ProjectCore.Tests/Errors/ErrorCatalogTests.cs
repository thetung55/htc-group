using System.Text.RegularExpressions;
using ProjectCore.Domain.Errors;
using ProjectCore.Presentation.API.Errors;

namespace ProjectCore.Tests.Errors;

public sealed class ErrorCatalogTests
{
    [Fact]
    public void Catalog_has_no_problems()
        => Assert.Empty(ErrorCatalog.Validate());

    [Fact]
    public void Every_group_declares_at_least_one_error()
        => Assert.All(ErrorCatalog.Groups, g => Assert.NotEmpty(g.Errors));

    [Fact]
    public void Codes_are_unique()
    {
        var codes = ErrorCatalog.All.Select(e => e.Code).ToList();
        Assert.Equal(codes.Count, codes.Distinct().Count());
    }

    [Fact]
    public void Every_code_is_inside_its_module_range()
        => Assert.All(ErrorCatalog.Groups, g =>
            Assert.All(g.Errors, e => Assert.InRange(e.Code, g.From, g.To)));

    [Fact]
    public void Every_message_is_Vietnamese_sentence_and_formats_with_its_placeholders()
    {
        foreach (var e in ErrorCatalog.All)
        {
            Assert.False(string.IsNullOrWhiteSpace(e.Message), $"{e.Code} has no message");
            Assert.EndsWith(".", e.Message.TrimEnd(')'));
            var placeholders = Regex.Matches(e.Message, @"\{(\d+)\}").Select(m => int.Parse(m.Groups[1].Value)).ToList();
            var args = Enumerable.Range(0, placeholders.Count == 0 ? 0 : placeholders.Max() + 1).Select(i => (object?)$"arg{i}").ToArray();
            var formatted = e.Format(args); // throws FormatException on a broken template
            Assert.DoesNotContain("{", formatted);
        }
    }

    [Fact]
    public void Find_returns_the_definition_by_code()
    {
        Assert.Same(ErrorCodes.User.EmailExists, ErrorCatalog.Find(ErrorCodes.User.EmailExists.Code));
        Assert.Null(ErrorCatalog.Find(9999));
    }

    [Fact]
    public void Generated_document_lists_every_code()
    {
        var doc = ErrorCodesDocument.Build();
        Assert.All(ErrorCatalog.All, e => Assert.Contains($"| {e.Code} |", doc));
    }

    [Fact]
    public void Committed_document_is_up_to_date()
    {
        var path = Path.Combine(SolutionDirectory(), "docs", "error-codes.md");
        Assert.True(File.Exists(path), "docs/error-codes.md is missing");
        Assert.Equal(Normalize(ErrorCodesDocument.Build()), Normalize(File.ReadAllText(path)));
    }

    [Theory]
    [InlineData(ErrorKind.Validation, 400)]
    [InlineData(ErrorKind.BusinessRule, 400)]
    [InlineData(ErrorKind.NotFound, 404)]
    [InlineData(ErrorKind.Conflict, 409)]
    [InlineData(ErrorKind.Unauthorized, 401)]
    [InlineData(ErrorKind.Forbidden, 403)]
    [InlineData(ErrorKind.TooManyRequests, 429)]
    [InlineData(ErrorKind.BadGateway, 502)]
    [InlineData(ErrorKind.ServiceUnavailable, 503)]
    [InlineData(ErrorKind.GatewayTimeout, 504)]
    [InlineData(ErrorKind.Internal, 500)]
    public void Kind_maps_to_http_status(ErrorKind kind, int status)
        => Assert.Equal(status, ErrorHttp.StatusOf(kind));

    private static string Normalize(string s) => s.Replace("\r\n", "\n").Trim();

    private static string SolutionDirectory()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null && !File.Exists(Path.Combine(dir.FullName, "ProjectCore.sln"))) dir = dir.Parent;
        return dir?.FullName ?? throw new DirectoryNotFoundException("ProjectCore.sln not found above the test output folder.");
    }
}
