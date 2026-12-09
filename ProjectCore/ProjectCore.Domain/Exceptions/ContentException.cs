using ProjectCore.Domain.Errors;

namespace ProjectCore.Domain.Exceptions;

public abstract class ContentException(ErrorDefinition error, params object?[] args) : DomainException(error, args);

/// <summary>Content item (product, post, category, media…) not found → 404. Pass the module's NotFound code.</summary>
public sealed class ContentNotFoundException(ErrorDefinition error, params object?[] args) : ContentException(error, args);

/// <summary>Slug already used by another item → 409. Pass the module's SlugExists code.</summary>
public sealed class SlugAlreadyExistsException(ErrorDefinition error, params object?[] args) : ContentException(error, args);

/// <summary>Item cannot be deleted because other content references it → 400.</summary>
public sealed class ContentInUseException(ErrorDefinition error, params object?[] args) : ContentException(error, args);

/// <summary>Uploaded / selected file rejected (type, size, not an image…) → 400.</summary>
public sealed class InvalidMediaException(ErrorDefinition error, params object?[] args) : ContentException(error, args);

/// <summary>AI translation provider/configuration/output failure (502/503/504 according to ErrorKind).</summary>
public sealed class TranslationException(ErrorDefinition error, params object?[] args) : ContentException(error, args);
