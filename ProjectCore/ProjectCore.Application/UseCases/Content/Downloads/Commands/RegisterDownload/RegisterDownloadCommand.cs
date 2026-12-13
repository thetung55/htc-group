using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Downloads.Commands.RegisterDownload;

/// <summary>"Táº£i xuá»‘ng": counts the download (once per client per 30 minutes, BR-020) and returns the file URL.</summary>
public sealed class RegisterDownloadCommand : ICommand<DownloadLinkDto>
{
    public Guid Id { get; init; }
    public string ClientKey { get; init; } = default!;
}
