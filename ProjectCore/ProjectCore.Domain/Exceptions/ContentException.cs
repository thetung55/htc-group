namespace ProjectCore.Domain.Exceptions;

public abstract class ContentException : DomainException
{
    protected ContentException(string message) : base(message) { }
}

/// <summary>Content item (product, post, category, media…) not found → 404.</summary>
public sealed class ContentNotFoundException : ContentException
{
    public ContentNotFoundException(string entity, object key)
        : base($"{entity} '{key}' was not found.") { }
}

/// <summary>Slug already used by another item → 409.</summary>
public sealed class SlugAlreadyExistsException : ContentException
{
    public SlugAlreadyExistsException(string entity, string slug)
        : base($"{entity} with slug '{slug}' already exists.") { }
}

/// <summary>Item cannot be deleted because other content references it → 400.</summary>
public sealed class ContentInUseException : ContentException
{
    public ContentInUseException(string entity, object key, string reason)
        : base($"{entity} '{key}' cannot be deleted: {reason}.") { }
}

/// <summary>Uploaded file rejected (type/size) → 400.</summary>
public sealed class InvalidMediaException : ContentException
{
    public InvalidMediaException(string message) : base(message) { }
}
