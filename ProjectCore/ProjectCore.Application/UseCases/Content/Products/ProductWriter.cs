using ProjectCore.Domain.Errors;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Products;

/// <summary>Validates and applies the editor form to a product (shared by create and update).</summary>
public sealed class ProductWriter(
    IProductRepository productRepository,
    IProductCategoryRepository categoryRepository,
    IMediaRepository mediaRepository,
    IHtmlSanitizer htmlSanitizer)
{
    public async Task ApplyAsync(Product product, ProductInput input, Guid userId, CancellationToken cancellationToken)
    {
        var slug = ContentSlugs.Resolve(input.Slug, input.Name);
        if (await productRepository.ExistsBySlugAsync(slug, product.Id, cancellationToken))
            throw new SlugAlreadyExistsException(ErrorCodes.Product.SlugExists, slug.Value);

        await mediaRepository.EnsureMediaExistAsync([input.CoverMediaId], cancellationToken, imagesOnly: true);
        await mediaRepository.EnsureMediaExistAsync(input.ImageMediaIds.Select(x => (Guid?)x), cancellationToken, imagesOnly: true);
        await categoryRepository.EnsureCategoriesExistAsync(input.CategoryIds.Distinct().ToList(), cancellationToken);

        product.UpdateDetails(
            input.Name,
            slug,
            input.ShortDescription,
            htmlSanitizer.Sanitize(input.ContentHtml),
            input.SortOrder,
            userId,
            input.NameEn,
            input.ShortDescriptionEn,
            ContentLocale.SanitizeOptionalEnHtml(input.ContentHtmlEn, htmlSanitizer));
        product.SetCover(input.CoverMediaId);
        product.SetImages(input.ImageMediaIds);
        product.SetCategories(input.CategoryIds);
        product.SetSpecs(input.Specs.Select(s => (s.Label, s.Value, s.LabelEn, s.ValueEn)));
        product.SetShowOnHome(input.ShowOnHome, userId);
        product.SetSeo(input.SeoTitle, input.SeoDescription, input.SeoTitleEn, input.SeoDescriptionEn);
        product.ApplyPublishing(input.Publish, input.PublishedAt, userId);
    }
}
