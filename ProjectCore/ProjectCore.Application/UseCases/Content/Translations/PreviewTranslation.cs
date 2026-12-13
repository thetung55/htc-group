using ProjectCore.Application.Abstractions.Messaging;
using System.Diagnostics;
using System.Text.RegularExpressions;
using MediatR;
using Microsoft.Extensions.Logging;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Application.UseCases.Content.Translations;

public sealed record TranslationFieldSpec(string SourceField, string TargetField, bool IsHtml = false);

public sealed record TranslationResourceSpec(
    string Resource,
    string CreatePermission,
    string UpdatePermission,
    IReadOnlyList<TranslationFieldSpec> Fields,
    bool SupportsDynamicProductSpecs = false);

public static partial class TranslationResourceCatalog
{
    [GeneratedRegex(@"^spec(Label|Value)_(\d+)$")]
    private static partial Regex ProductSpecKeyRegex();

    private static readonly Dictionary<string, TranslationResourceSpec> Specs = new(StringComparer.OrdinalIgnoreCase)
    {
        ["project"] = new("project", "PROJECTS.CREATE", "PROJECTS.UPDATE",
        [
            new("title", "titleEn"),
            new("excerpt", "excerptEn"),
            new("contentHtml", "contentHtmlEn", IsHtml: true),
            new("seoTitle", "seoTitleEn"),
            new("seoDescription", "seoDescriptionEn"),
        ]),
        ["post"] = new("post", "POSTS.CREATE", "POSTS.UPDATE",
        [
            new("title", "titleEn"),
            new("excerpt", "excerptEn"),
            new("contentHtml", "contentHtmlEn", IsHtml: true),
            new("seoTitle", "seoTitleEn"),
            new("seoDescription", "seoDescriptionEn"),
        ]),
        ["product"] = new("product", "PRODUCTS.CREATE", "PRODUCTS.UPDATE",
        [
            new("name", "nameEn"),
            new("shortDescription", "shortDescriptionEn"),
            new("contentHtml", "contentHtmlEn", IsHtml: true),
            new("seoTitle", "seoTitleEn"),
            new("seoDescription", "seoDescriptionEn"),
        ], SupportsDynamicProductSpecs: true),
        ["projectType"] = new("projectType", "PROJECTTYPES.CREATE", "PROJECTTYPES.UPDATE",
        [
            new("name", "nameEn"),
        ]),
        ["productCategory"] = new("productCategory", "PRODUCTCATEGORIES.CREATE", "PRODUCTCATEGORIES.UPDATE",
        [
            new("name", "nameEn"),
            new("description", "descriptionEn"),
        ]),
        ["postCategory"] = new("postCategory", "POSTCATEGORIES.CREATE", "POSTCATEGORIES.UPDATE",
        [
            new("name", "nameEn"),
            new("description", "descriptionEn"),
        ]),
        ["downloadCategory"] = new("downloadCategory", "DOWNLOADCATEGORIES.CREATE", "DOWNLOADCATEGORIES.UPDATE",
        [
            new("name", "nameEn"),
            new("description", "descriptionEn"),
        ]),
        ["download"] = new("download", "DOWNLOADFILES.CREATE", "DOWNLOADFILES.UPDATE",
        [
            new("title", "titleEn"),
        ]),
        ["banner"] = new("banner", "BANNERS.CREATE", "BANNERS.UPDATE",
        [
            new("title", "titleEn"),
        ]),
        ["video"] = new("video", "VIDEOS.CREATE", "VIDEOS.UPDATE",
        [
            new("title", "titleEn"),
        ]),
        ["testimonial"] = new("testimonial", "TESTIMONIALS.CREATE", "TESTIMONIALS.UPDATE",
        [
            new("roleOrCompany", "roleOrCompanyEn"),
            new("quote", "quoteEn"),
        ]),
    };

    public static TranslationResourceSpec Resolve(string? resource)
    {
        var key = (resource ?? string.Empty).Trim();
        if (!Specs.TryGetValue(key, out var spec))
            throw new DomainValidationException(ErrorCodes.Translation.UnsupportedResource, key);
        return spec;
    }

    public static string RequiredPermission(TranslationResourceSpec spec, Guid? id)
        => id.HasValue ? spec.UpdatePermission : spec.CreatePermission;

    public static TranslationFieldSpec ResolveField(TranslationResourceSpec spec, string fieldName)
    {
        var direct = spec.Fields.FirstOrDefault(f => string.Equals(f.SourceField, fieldName, StringComparison.Ordinal));
        if (direct is not null) return direct;

        if (spec.SupportsDynamicProductSpecs)
        {
            var m = ProductSpecKeyRegex().Match(fieldName);
            if (m.Success)
            {
                var part = m.Groups[1].Value; // Label | Value
                var idx = m.Groups[2].Value;
                return new TranslationFieldSpec(fieldName, $"spec{part}En_{idx}");
            }
        }

        throw new DomainValidationException(ErrorCodes.Translation.UnsupportedField, fieldName);
    }
}

public sealed class PreviewTranslationCommand : ICommand<PreviewTranslationResult>
{
    public string Resource { get; init; } = default!;
    public Guid? Id { get; init; }
    public IReadOnlyDictionary<string, string?> Fields { get; init; } = new Dictionary<string, string?>();
    public Guid RequestedBy { get; init; }
}

public sealed record PreviewTranslationResult(IReadOnlyDictionary<string, string> Fields);

public sealed class PreviewTranslationHandler(
    IContentTranslator translator,
    IHtmlTranslationProcessor htmlProcessor,
    TranslationOptions options,
    ILogger<PreviewTranslationHandler> logger) : ICommandHandler<PreviewTranslationCommand, PreviewTranslationResult>
{
    public async Task<PreviewTranslationResult> Handle(PreviewTranslationCommand command, CancellationToken cancellationToken)
    {
        var spec = TranslationResourceCatalog.Resolve(command.Resource);
        if (command.Fields is null || command.Fields.Count == 0)
            throw new DomainValidationException(ErrorCodes.Translation.NoSourceContent);

        var maxChars = options.EffectiveMaxInputChars;
        var totalChars = 0;

        var plainPlans = new List<(string TargetField, string SegmentKey)>();
        var htmlPlans = new List<(string TargetField, HtmlTranslationPlan Plan, string OriginalHtml)>();
        var segmentsToTranslate = new Dictionary<string, string>(StringComparer.Ordinal);
        var passthroughResults = new Dictionary<string, string>(StringComparer.Ordinal);

        foreach (var (rawKey, rawValue) in command.Fields)
        {
            var fieldSpec = TranslationResourceCatalog.ResolveField(spec, rawKey);
            if (string.IsNullOrWhiteSpace(rawValue)) continue;

            totalChars += rawValue.Length;
            if (totalChars > maxChars)
                throw new DomainValidationException(ErrorCodes.Translation.InputTooLarge, maxChars);

            if (fieldSpec.IsHtml)
            {
                var plan = htmlProcessor.Extract(rawValue, $"h_{fieldSpec.SourceField}_");
                if (plan.Segments.Count == 0)
                {
                    // Image-only / markup-only HTML needs no provider call; preserve sanitized original markup
                    passthroughResults[fieldSpec.TargetField] = plan.Reassemble(new Dictionary<string, string>());
                }
                else
                {
                    foreach (var (segKey, segVal) in plan.Segments)
                        segmentsToTranslate[segKey] = segVal;
                    htmlPlans.Add((fieldSpec.TargetField, plan, rawValue));
                }
            }
            else
            {
                var segKey = $"p_{fieldSpec.SourceField}";
                segmentsToTranslate[segKey] = rawValue.Trim();
                plainPlans.Add((fieldSpec.TargetField, segKey));
            }
        }

        if (segmentsToTranslate.Count == 0 && passthroughResults.Count == 0)
            throw new DomainValidationException(ErrorCodes.Translation.NoSourceContent);

        var sw = Stopwatch.StartNew();
        IReadOnlyDictionary<string, string> translatedSegments = new Dictionary<string, string>();
        if (segmentsToTranslate.Count > 0)
        {
            using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            timeoutCts.CancelAfter(TimeSpan.FromSeconds(options.EffectiveTimeoutSeconds));
            try
            {
                translatedSegments = await translator.TranslateToEnglishAsync(segmentsToTranslate, timeoutCts.Token);
            }
            catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
            {
                logger.LogWarning("Translation preview timed out. Resource={Resource} SegmentCount={Count} InputChars={Chars} ElapsedMs={Ms}",
                    spec.Resource, segmentsToTranslate.Count, totalChars, sw.ElapsedMilliseconds);
                throw new TranslationException(ErrorCodes.Translation.ProviderTimeout);
            }
            catch (TranslationException ex)
            {
                logger.LogWarning("Translation preview failed. Resource={Resource} ErrorCode={Code} ElapsedMs={Ms}",
                    spec.Resource, ex.Error.Code, sw.ElapsedMilliseconds);
                throw;
            }
            catch (Exception)
            {
                logger.LogWarning("Translation preview provider error. Resource={Resource} ElapsedMs={Ms}",
                    spec.Resource, sw.ElapsedMilliseconds);
                throw new TranslationException(ErrorCodes.Translation.ProviderFailed);
            }

            foreach (var expectedKey in segmentsToTranslate.Keys)
            {
                if (!translatedSegments.TryGetValue(expectedKey, out var value) || string.IsNullOrWhiteSpace(value))
                {
                    logger.LogWarning("Translation preview returned incomplete fields. Resource={Resource} ExpectedSegments={Count}",
                        spec.Resource, segmentsToTranslate.Count);
                    throw new TranslationException(ErrorCodes.Translation.IncompleteResult);
                }
            }
        }

        var output = new Dictionary<string, string>(passthroughResults, StringComparer.Ordinal);
        foreach (var (targetField, segKey) in plainPlans)
        {
            output[targetField] = translatedSegments[segKey].Trim();
        }
        foreach (var (targetField, plan, _) in htmlPlans)
        {
            output[targetField] = plan.Reassemble(translatedSegments);
        }

        logger.LogInformation(
            "Translation preview completed. Resource={Resource} FieldCount={FieldCount} SegmentCount={SegmentCount} InputChars={InputChars} ElapsedMs={ElapsedMs} By={UserId}",
            spec.Resource, output.Count, segmentsToTranslate.Count, totalChars, sw.ElapsedMilliseconds, command.RequestedBy);

        return new PreviewTranslationResult(output);
    }
}
