namespace ProjectCore.Application.Interfaces;

/// <summary>Removes scripts, event handlers and other unsafe markup from rich-text HTML before it is stored.</summary>
public interface IHtmlSanitizer
{
    string? Sanitize(string? html);
}
