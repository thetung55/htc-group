using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.ValueObjects.Content;

namespace ProjectCore.Application.Common.Content;

internal static class PublicSlug
{
    /// <summary>Invalid slugs from public URLs mean "not found" (404), not "bad request".</summary>
    public static async Task<T?> FindAsync<T>(string? value, Func<Slug, Task<T?>> find) where T : class
    {
        Slug slug;
        try { slug = new Slug(value ?? string.Empty); }
        catch (DomainValidationException) { return null; }
        return await find(slug);
    }
}
