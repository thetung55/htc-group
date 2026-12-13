namespace ProjectCore.Application.Interfaces;

public enum FileStorageServingMode
{
    LocalDirectory,
    ExternalRedirect,
}

/// <summary>
/// Describes how uploaded media stored by <see cref="IFileStorage"/> should be exposed over HTTP
/// without coupling the Presentation layer to concrete Infrastructure storage classes.
/// </summary>
public sealed record FileStorageServingOptions(
    FileStorageServingMode Mode,
    string? LocalRootPath = null,
    string? RedirectBaseUrl = null);
