namespace ProjectCore.Infrastructure.Mailing;

/// <summary>Bound from the "Smtp" section (env: Smtp__Host, Smtp__Password, …). Empty Host = emails are only logged.</summary>
public sealed class SmtpOptions
{
    public string? Host { get; set; }
    public int Port { get; set; } = 587;
    public string? UserName { get; set; }
    public string? Password { get; set; }
    public string FromEmail { get; set; } = "no-reply@localhost";
    public string? FromName { get; set; }
    /// <summary>Auto | StartTls | SslOnConnect | None. Auto = SSL on 465, STARTTLS when offered otherwise.</summary>
    public string Security { get; set; } = "Auto";
    public int TimeoutSeconds { get; set; } = 30;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(Host);
}
