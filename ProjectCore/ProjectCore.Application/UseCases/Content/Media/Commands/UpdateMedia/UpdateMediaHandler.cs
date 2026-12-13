using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Media.Commands.UpdateMedia;

public sealed class UpdateMediaHandler(IMediaRepository mediaRepository, IUnitOfWork unitOfWork)
    : ICommandHandler<UpdateMediaCommand>
{
    public async Task<Unit> Handle(UpdateMediaCommand command, CancellationToken cancellationToken)
    {
        var media = await mediaRepository.GetByIdAsync(command.Id, cancellationToken)
                    ?? throw new ContentNotFoundException(ErrorCodes.Media.NotFound);
        media.UpdateAltText(command.AltText, command.UpdatedBy);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Unit.Value;
    }
}
