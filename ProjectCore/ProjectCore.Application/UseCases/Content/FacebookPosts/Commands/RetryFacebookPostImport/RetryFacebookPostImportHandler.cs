using MediatR;
using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.FacebookPosts.Commands.RetryFacebookPostImport;

public sealed class RetryFacebookPostImportHandler(
    IFacebookPostImportRepository repository,
    IUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider) : ICommandHandler<RetryFacebookPostImportCommand>
{
    public async Task<Unit> Handle(RetryFacebookPostImportCommand command, CancellationToken cancellationToken)
    {
        var import = await repository.GetByIdAsync(command.Id, cancellationToken)
                     ?? throw new ContentNotFoundException(ErrorCodes.Facebook.ImportNotFound);
        import.Retry(dateTimeProvider.UtcNow);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Unit.Value;
    }
}
