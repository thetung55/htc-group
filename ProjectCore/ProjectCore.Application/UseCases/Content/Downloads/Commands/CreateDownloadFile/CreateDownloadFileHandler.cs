using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Downloads.Commands.CreateDownloadFile;

public sealed class CreateDownloadFileHandler(
    IDownloadFileRepository repository,
    DownloadFileWriter writer,
    IUnitOfWork unitOfWork,
    ILogger<CreateDownloadFileHandler> logger) : ICommandHandler<CreateDownloadFileCommand, Guid>
{
    public async Task<Guid> Handle(CreateDownloadFileCommand command, CancellationToken cancellationToken)
    {
        var file = new DownloadFile(Guid.NewGuid(), command.Input.Title, ContentSlugs.Resolve(command.Input.Slug, command.Input.Title), command.CreatedBy);
        await writer.ApplyAsync(file, command.Input, command.CreatedBy, cancellationToken);
        await repository.AddAsync(file, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(LogEvents.ContentCreated, "Download file created. Id={Id} By={UserId}", file.Id, command.CreatedBy);
        return file.Id;
    }
}
