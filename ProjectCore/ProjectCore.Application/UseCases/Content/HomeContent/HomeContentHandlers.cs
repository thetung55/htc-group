using ProjectCore.Application.Abstractions.Messaging;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Application.Logging;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.HomeContent;

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Partners Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

public sealed class GetPartnersQuery : IQuery<IReadOnlyList<PartnerDto>>
{
    public bool ActiveOnly { get; init; }
}

public sealed class GetPartnersHandler(IPartnerRepository repository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetPartnersQuery, IReadOnlyList<PartnerDto>>
{
    public async Task<IReadOnlyList<PartnerDto>> Handle(GetPartnersQuery query, CancellationToken cancellationToken)
        => (await repository.GetAllAsync(query.ActiveOnly, cancellationToken)).Select(x => x.ToDto(mediaUrls)).ToList();
}

public sealed class SavePartnerCommand : ICommand<Guid>
{
    public Guid? Id { get; init; }
    public string Name { get; init; } = default!;
    public Guid LogoMediaId { get; init; }
    public string? WebsiteUrl { get; init; }
    public int SortOrder { get; init; }
    public bool IsActive { get; init; } = true;
    public Guid UserId { get; init; }
}

public sealed class SavePartnerHandler(
    IPartnerRepository repository,
    IMediaRepository mediaRepository,
    IUnitOfWork unitOfWork,
    ILogger<SavePartnerHandler> logger) : ICommandHandler<SavePartnerCommand, Guid>
{
    public async Task<Guid> Handle(SavePartnerCommand command, CancellationToken cancellationToken)
    {
        await mediaRepository.EnsureMediaExistAsync([command.LogoMediaId], cancellationToken, imagesOnly: true);

        Partner partner;
        if (command.Id is { } id)
        {
            partner = await repository.GetByIdAsync(id, cancellationToken)
                ?? throw new ContentNotFoundException(ErrorCodes.HomeContent.PartnerNotFound);
            partner.Update(command.Name, command.LogoMediaId, command.WebsiteUrl, command.SortOrder, command.IsActive, command.UserId);
        }
        else
        {
            partner = new Partner(Guid.NewGuid(), command.Name, command.LogoMediaId, command.WebsiteUrl, command.SortOrder, command.IsActive, command.UserId);
            await repository.AddAsync(partner, cancellationToken);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(command.Id is null ? LogEvents.ContentCreated : LogEvents.ContentUpdated,
            "Partner saved. Id={Id} By={UserId}", partner.Id, command.UserId);
        return partner.Id;
    }
}

public sealed class DeletePartnerCommand : ICommand
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}

public sealed class DeletePartnerHandler(
    IPartnerRepository repository,
    IUnitOfWork unitOfWork,
    ILogger<DeletePartnerHandler> logger) : ICommandHandler<DeletePartnerCommand>
{
    public async Task<Unit> Handle(DeletePartnerCommand command, CancellationToken cancellationToken)
    {
        var partner = await repository.GetByIdAsync(command.Id, cancellationToken)
            ?? throw new ContentNotFoundException(ErrorCodes.HomeContent.PartnerNotFound);
        repository.Remove(partner);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(LogEvents.ContentDeleted, "Partner deleted. Id={Id} By={UserId}", partner.Id, command.DeletedBy);
        return Unit.Value;
    }
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Testimonials Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

public sealed class GetTestimonialsQuery : IQuery<IReadOnlyList<TestimonialDto>>
{
    public bool ActiveOnly { get; init; }
}

public sealed class GetTestimonialsHandler(ITestimonialRepository repository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetTestimonialsQuery, IReadOnlyList<TestimonialDto>>
{
    public async Task<IReadOnlyList<TestimonialDto>> Handle(GetTestimonialsQuery query, CancellationToken cancellationToken)
        => (await repository.GetAllAsync(query.ActiveOnly, cancellationToken)).Select(x => x.ToDto(mediaUrls)).ToList();
}

public sealed class SaveTestimonialCommand : ICommand<Guid>
{
    public Guid? Id { get; init; }
    public string AuthorName { get; init; } = default!;
    public string? RoleOrCompany { get; init; }
    public string? RoleOrCompanyEn { get; init; }
    public Guid? AvatarMediaId { get; init; }
    public string Quote { get; init; } = default!;
    public string? QuoteEn { get; init; }
    public int SortOrder { get; init; }
    public bool IsActive { get; init; } = true;
    public Guid UserId { get; init; }
}

public sealed class SaveTestimonialHandler(
    ITestimonialRepository repository,
    IMediaRepository mediaRepository,
    IUnitOfWork unitOfWork,
    ILogger<SaveTestimonialHandler> logger) : ICommandHandler<SaveTestimonialCommand, Guid>
{
    public async Task<Guid> Handle(SaveTestimonialCommand command, CancellationToken cancellationToken)
    {
        await mediaRepository.EnsureMediaExistAsync([command.AvatarMediaId], cancellationToken, imagesOnly: true);

        Testimonial item;
        if (command.Id is { } id)
        {
            item = await repository.GetByIdAsync(id, cancellationToken)
                ?? throw new ContentNotFoundException(ErrorCodes.HomeContent.TestimonialNotFound);
            item.Update(command.AuthorName, command.RoleOrCompany, command.AvatarMediaId, command.Quote, command.SortOrder, command.IsActive, command.UserId,
                command.RoleOrCompanyEn, command.QuoteEn);
        }
        else
        {
            item = new Testimonial(Guid.NewGuid(), command.AuthorName, command.RoleOrCompany, command.AvatarMediaId, command.Quote, command.SortOrder, command.IsActive, command.UserId,
                command.RoleOrCompanyEn, command.QuoteEn);
            await repository.AddAsync(item, cancellationToken);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(command.Id is null ? LogEvents.ContentCreated : LogEvents.ContentUpdated,
            "Testimonial saved. Id={Id} By={UserId}", item.Id, command.UserId);
        return item.Id;
    }
}

public sealed class DeleteTestimonialCommand : ICommand
{
    public Guid Id { get; init; }
    public Guid DeletedBy { get; init; }
}

public sealed class DeleteTestimonialHandler(
    ITestimonialRepository repository,
    IUnitOfWork unitOfWork,
    ILogger<DeleteTestimonialHandler> logger) : ICommandHandler<DeleteTestimonialCommand>
{
    public async Task<Unit> Handle(DeleteTestimonialCommand command, CancellationToken cancellationToken)
    {
        var item = await repository.GetByIdAsync(command.Id, cancellationToken)
            ?? throw new ContentNotFoundException(ErrorCodes.HomeContent.TestimonialNotFound);
        repository.Remove(item);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(LogEvents.ContentDeleted, "Testimonial deleted. Id={Id} By={UserId}", item.Id, command.DeletedBy);
        return Unit.Value;
    }
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Public Home Content Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

public sealed class GetHomeContentQuery : IQuery<HomeContentDto>
{
    public string? Locale { get; init; }
}

public sealed class GetHomeContentHandler(
    IPartnerRepository partnerRepository,
    ITestimonialRepository testimonialRepository,
    IMediaUrlResolver mediaUrls) : IQueryHandler<GetHomeContentQuery, HomeContentDto>
{
    public async Task<HomeContentDto> Handle(GetHomeContentQuery query, CancellationToken cancellationToken)
    {
        var isEn = ContentLocale.IsEn(query.Locale);
        var partners = await partnerRepository.GetAllAsync(activeOnly: true, cancellationToken);
        var testimonials = await testimonialRepository.GetAllAsync(activeOnly: true, cancellationToken);
        return new HomeContentDto(
            partners.Select(p => p.ToDto(mediaUrls)).ToList(),
            testimonials.Select(t => t.ToDto(mediaUrls, isEn)).ToList());
    }
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Site Appearance Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

public sealed class GetSiteAppearanceQuery : IQuery<SiteAppearanceDto> { }

public sealed class GetSiteAppearanceHandler(ISiteAppearanceRepository repository, IMediaUrlResolver mediaUrls)
    : IQueryHandler<GetSiteAppearanceQuery, SiteAppearanceDto>
{
    public async Task<SiteAppearanceDto> Handle(GetSiteAppearanceQuery query, CancellationToken cancellationToken)
        => (await repository.GetAsync(cancellationToken)).ToDto(mediaUrls);
}

public sealed class UpdateSiteAppearanceCommand : ICommand
{
    public Guid? LightLogoMediaId { get; init; }
    public Guid? DarkLogoMediaId { get; init; }
    public string FontFamily { get; init; } = SiteAppearance.DefaultFontFamily;
    public string LightPrimaryColor { get; init; } = SiteAppearance.DefaultLightPrimaryColor;
    public string LightBackgroundColor { get; init; } = SiteAppearance.DefaultLightBackgroundColor;
    public string LightTextColor { get; init; } = SiteAppearance.DefaultLightTextColor;
    public string DarkPrimaryColor { get; init; } = SiteAppearance.DefaultDarkPrimaryColor;
    public string DarkBackgroundColor { get; init; } = SiteAppearance.DefaultDarkBackgroundColor;
    public string DarkTextColor { get; init; } = SiteAppearance.DefaultDarkTextColor;
    public Guid UpdatedBy { get; init; }
}

public sealed class UpdateSiteAppearanceHandler(
    ISiteAppearanceRepository repository,
    IMediaRepository mediaRepository,
    IUnitOfWork unitOfWork,
    ILogger<UpdateSiteAppearanceHandler> logger) : ICommandHandler<UpdateSiteAppearanceCommand>
{
    public async Task<Unit> Handle(UpdateSiteAppearanceCommand command, CancellationToken cancellationToken)
    {
        await mediaRepository.EnsureMediaExistAsync([command.LightLogoMediaId, command.DarkLogoMediaId], cancellationToken, imagesOnly: true);

        var appearance = await repository.GetAsync(cancellationToken);
        if (appearance is null)
        {
            appearance = new SiteAppearance(command.UpdatedBy);
            await repository.AddAsync(appearance, cancellationToken);
        }

        appearance.Update(
            command.LightLogoMediaId,
            command.DarkLogoMediaId,
            command.FontFamily,
            command.LightPrimaryColor,
            command.LightBackgroundColor,
            command.LightTextColor,
            command.DarkPrimaryColor,
            command.DarkBackgroundColor,
            command.DarkTextColor,
            command.UpdatedBy);

        await unitOfWork.SaveChangesAsync(cancellationToken);
        logger.LogInformation(LogEvents.ContentUpdated, "SiteAppearance updated. Font={Font} By={UserId}", appearance.FontFamily, command.UpdatedBy);
        return Unit.Value;
    }
}
