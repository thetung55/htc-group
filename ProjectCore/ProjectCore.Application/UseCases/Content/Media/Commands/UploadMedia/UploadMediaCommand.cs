using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Media.Commands.UploadMedia;

public sealed class UploadMediaCommand : ICommand<MediaDto>
{
    public string FileName { get; init; } = default!;
    public long Length { get; init; }
    /// <summary>Must be readable and seekable (the handler checks the file signature first).</summary>
    public Stream Content { get; init; } = default!;
    public string? AltText { get; init; }
    public Guid CreatedBy { get; init; }
}
