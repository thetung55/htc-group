namespace ProjectCore.Infrastructure.Repositories;

/// <summary>
/// Builds ILIKE patterns for keyword search. PostgreSQL LIKE is case-sensitive, so repositories use
/// EF.Functions.ILike(column, SearchPattern.Contains(keyword)) to keep the case-insensitive "contains"
/// behaviour of the former SQL Server collation. Wildcards typed by the user are matched literally.
/// </summary>
internal static class SearchPattern
{
    public static string Contains(string keyword) => "%" + Escape(keyword) + "%";

    public static string StartsWith(string prefix) => Escape(prefix) + "%";

    // '\' is the default LIKE escape character in PostgreSQL.
    private static string Escape(string value) =>
        value.Replace(@"\", @"\\").Replace("%", @"\%").Replace("_", @"\_");
}
