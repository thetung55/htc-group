using System.Reflection;

namespace ProjectCore.Domain.Errors;

/// <summary>All errors declared in <see cref="ErrorCodes"/> (one nested class per module), read once by reflection.</summary>
public static class ErrorCatalog
{
    public sealed record Group(string Name, string Module, int From, int To, IReadOnlyList<ErrorDefinition> Errors);

    private static readonly Lazy<IReadOnlyList<Group>> _groups = new(Load);
    private static readonly Lazy<IReadOnlyDictionary<int, ErrorDefinition>> _byCode =
        new(() => _groups.Value.SelectMany(g => g.Errors).ToDictionary(e => e.Code));

    public static IReadOnlyList<Group> Groups => _groups.Value;

    public static IEnumerable<ErrorDefinition> All => _groups.Value.SelectMany(g => g.Errors);

    public static ErrorDefinition? Find(int code) => _byCode.Value.GetValueOrDefault(code);

    /// <summary>
    /// Problems in the catalog (duplicate codes, code outside its module range, empty message,
    /// missing/overlapping ranges). Empty when the catalog is valid. Checked by unit tests and at startup.
    /// </summary>
    public static IReadOnlyList<string> Validate()
    {
        var problems = new List<string>();
        var groups = Load(); // fresh read: must not throw on duplicates
        foreach (var g in groups)
        {
            foreach (var e in g.Errors)
            {
                if (e.Code < g.From || e.Code > g.To)
                    problems.Add($"{g.Name}: code {e.Code} is outside {g.From}-{g.To}.");
                if (string.IsNullOrWhiteSpace(e.Message))
                    problems.Add($"{g.Name}: code {e.Code} has no message.");
            }
        }
        foreach (var dup in groups.SelectMany(g => g.Errors).GroupBy(e => e.Code).Where(x => x.Count() > 1))
            problems.Add($"Duplicate code {dup.Key}.");
        var ordered = groups.OrderBy(g => g.From).ToList();
        for (var i = 1; i < ordered.Count; i++)
            if (ordered[i].From <= ordered[i - 1].To)
                problems.Add($"Ranges of {ordered[i - 1].Name} and {ordered[i].Name} overlap.");
        return problems;
    }

    private static IReadOnlyList<Group> Load()
        => typeof(ErrorCodes)
            .GetNestedTypes(BindingFlags.Public)
            .Select(t => (Type: t, Range: t.GetCustomAttribute<ErrorRangeAttribute>()
                ?? throw new InvalidOperationException($"ErrorCodes.{t.Name} has no [ErrorRange].")))
            .OrderBy(x => x.Range.From)
            .Select(x => new Group(
                x.Type.Name,
                x.Range.Module,
                x.Range.From,
                x.Range.To,
                x.Type.GetFields(BindingFlags.Public | BindingFlags.Static)
                    .Where(f => f.FieldType == typeof(ErrorDefinition))
                    .Select(f => (ErrorDefinition)f.GetValue(null)!)
                    .OrderBy(e => e.Code)
                    .ToList()))
            .ToList();
}
