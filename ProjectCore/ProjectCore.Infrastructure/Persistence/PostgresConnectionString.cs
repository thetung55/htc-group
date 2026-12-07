using Microsoft.Extensions.Configuration;
using Npgsql;

namespace ProjectCore.Infrastructure.Persistence;

/// <summary>
/// Resolves the PostgreSQL connection string.
/// Priority: DATABASE_URL (URL form, e.g. postgres://user:pass@host:5432/db) → ConnectionStrings:DefaultConnection (Npgsql form).
/// </summary>
public static class PostgresConnectionString
{
    public const string DatabaseUrlKey = "DATABASE_URL";

    public static string Resolve(IConfiguration configuration)
    {
        var databaseUrl = Environment.GetEnvironmentVariable(DatabaseUrlKey) ?? configuration[DatabaseUrlKey];
        if (!string.IsNullOrWhiteSpace(databaseUrl))
            return FromUrl(databaseUrl);

        var connectionString = configuration.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new InvalidOperationException(
                $"Database is not configured: set {DatabaseUrlKey} or ConnectionStrings:DefaultConnection.");
        return connectionString;
    }

    /// <summary>Converts postgres://user:pass@host:port/db?sslmode=... into an Npgsql connection string.</summary>
    public static string FromUrl(string databaseUrl)
    {
        if (!Uri.TryCreate(databaseUrl.Trim(), UriKind.Absolute, out var uri)
            || (uri.Scheme != "postgres" && uri.Scheme != "postgresql"))
            throw new InvalidOperationException($"{DatabaseUrlKey} must look like postgres://user:password@host:5432/database.");

        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.IsDefaultPort || uri.Port <= 0 ? 5432 : uri.Port,
            Database = Uri.UnescapeDataString(uri.AbsolutePath.TrimStart('/')),
        };

        if (!string.IsNullOrEmpty(uri.UserInfo))
        {
            var parts = uri.UserInfo.Split(':', 2);
            builder.Username = Uri.UnescapeDataString(parts[0]);
            if (parts.Length > 1) builder.Password = Uri.UnescapeDataString(parts[1]);
        }

        // Extra query parameters (sslmode, channel_binding, pooling, ...) mapped to Npgsql keywords.
        foreach (var pair in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var kv = pair.Split('=', 2);
            var rawName = Uri.UnescapeDataString(kv[0]);
            var value = kv.Length > 1 ? Uri.UnescapeDataString(kv[1]) : string.Empty;
            var name = rawName.ToLowerInvariant() switch
            {
                "channel_binding" => "Channel Binding",
                "connect_timeout" => "Timeout",
                "application_name" => "Application Name",
                _ => rawName,
            };
            builder[name] = value;
        }

        return builder.ConnectionString;
    }
}
