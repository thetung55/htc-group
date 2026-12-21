using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.Enums;
using ProjectCore.Domain.ValueObjects.Content;

namespace ProjectCore.Infrastructure.Persistence;

internal static class ContentMapping
{
    public static readonly ValueConverter<Slug, string> SlugConverter = new(s => s.Value, v => new Slug(v));
    public static readonly ValueConverter<HexColor, string> HexColorConverter = new(c => c.Value, v => new HexColor(v));
    public static readonly ValueConverter<WebsiteUrl?, string?> WebsiteUrlConverter = new(
        u => u == null ? null : u.Value,
        v => WebsiteUrl.FromNullable(v));

    public static void MapSlug<T>(this EntityTypeBuilder<T> builder, System.Linq.Expressions.Expression<Func<T, Slug>> slug)
        where T : class
    {
        var property = builder.Property(slug).HasConversion(SlugConverter).HasMaxLength(Slug.MaxLength).IsRequired();
        builder.HasIndex(property.Metadata.Name).IsUnique();
    }

    public static void MapPublishable<T>(this EntityTypeBuilder<T> builder) where T : PublishableEntity
    {
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.MapSlug(x => x.Slug);
        builder.Property(x => x.PublishStatus).IsRequired();
        builder.Property(x => x.SeoTitle).HasMaxLength(255);
        builder.Property(x => x.SeoTitleEn).HasMaxLength(255);
        builder.Property(x => x.SeoDescription).HasMaxLength(500);
        builder.Property(x => x.SeoDescriptionEn).HasMaxLength(500);
        builder.HasIndex(x => x.LegacyId).IsUnique().HasFilter("\"LegacyId\" IS NOT NULL");
        builder.HasIndex(x => new { x.PublishStatus, x.PublishedAt });
    }

    public static void MapCategory<T>(this EntityTypeBuilder<T> builder, string table) where T : CategoryBase
    {
        builder.ToTable(table);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Name).HasMaxLength(CategoryBase.NameMaxLength).IsRequired();
        builder.Property(x => x.NameEn).HasMaxLength(CategoryBase.NameMaxLength);
        builder.MapSlug(x => x.Slug);
        builder.Property(x => x.Description).HasMaxLength(2000);
        builder.Property(x => x.DescriptionEn).HasMaxLength(2000);
        builder.HasIndex(x => x.LegacyId).IsUnique().HasFilter("\"LegacyId\" IS NOT NULL");
        builder.HasOne<T>().WithMany().HasForeignKey(x => x.ParentId).OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class MediaConfiguration : BaseEntityConfiguration<Media, Guid>
{
    public override void Configure(EntityTypeBuilder<Media> builder)
    {
        base.Configure(builder);
        builder.ToTable("Media");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.FileName).HasMaxLength(255).IsRequired();
        builder.Property(x => x.StoragePath).HasMaxLength(400).IsRequired();
        builder.HasIndex(x => x.StoragePath).IsUnique();
        builder.Property(x => x.MimeType).HasMaxLength(150).IsRequired();
        builder.Property(x => x.AltText).HasMaxLength(500);
        builder.Property(x => x.SourceUrl).HasMaxLength(1000);
        builder.Ignore(x => x.IsImage);
    }
}

public sealed class ProductCategoryConfiguration : BaseEntityConfiguration<ProductCategory, Guid>
{
    public override void Configure(EntityTypeBuilder<ProductCategory> builder)
    {
        base.Configure(builder);
        builder.MapCategory("ProductCategories");
        builder.HasOne(x => x.ImageMedia).WithMany().HasForeignKey(x => x.ImageMediaId).OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class PostCategoryConfiguration : BaseEntityConfiguration<PostCategory, Guid>
{
    public override void Configure(EntityTypeBuilder<PostCategory> builder)
    {
        base.Configure(builder);
        builder.MapCategory("PostCategories");
    }
}

public sealed class DownloadCategoryConfiguration : BaseEntityConfiguration<DownloadCategory, Guid>
{
    public override void Configure(EntityTypeBuilder<DownloadCategory> builder)
    {
        base.Configure(builder);
        builder.MapCategory("DownloadCategories");
    }
}

public sealed class ProductConfiguration : BaseEntityConfiguration<Product, Guid>
{
    public override void Configure(EntityTypeBuilder<Product> builder)
    {
        base.Configure(builder);
        builder.ToTable("Products");
        builder.MapPublishable();
        builder.Property(x => x.Name).HasMaxLength(Product.NameMaxLength).IsRequired();
        builder.Property(x => x.NameEn).HasMaxLength(Product.NameMaxLength);
        builder.Property(x => x.ShortDescription).HasMaxLength(2000);
        builder.Property(x => x.ShortDescriptionEn).HasMaxLength(2000);
        builder.Property(x => x.ContentHtml);
        builder.Property(x => x.ContentHtmlEn);
        builder.HasIndex(x => x.ShowOnHome);
        builder.HasOne(x => x.CoverMedia).WithMany().HasForeignKey(x => x.CoverMediaId).OnDelete(DeleteBehavior.NoAction);
        builder.Ignore(x => x.IsPublished);

        builder.HasMany(x => x.Categories).WithOne().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
        builder.Navigation(x => x.Categories).UsePropertyAccessMode(PropertyAccessMode.Field);
        builder.HasMany(x => x.Images).WithOne().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
        builder.Navigation(x => x.Images).UsePropertyAccessMode(PropertyAccessMode.Field);
        builder.HasMany(x => x.Specs).WithOne().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
        builder.Navigation(x => x.Specs).UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}

public sealed class ProductCategoryLinkConfiguration : IEntityTypeConfiguration<ProductCategoryLink>
{
    public void Configure(EntityTypeBuilder<ProductCategoryLink> builder)
    {
        builder.ToTable("ProductCategoryLinks");
        builder.HasKey(x => new { x.ProductId, x.CategoryId });
        builder.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class ProductImageConfiguration : IEntityTypeConfiguration<ProductImage>
{
    public void Configure(EntityTypeBuilder<ProductImage> builder)
    {
        builder.ToTable("ProductImages");
        builder.HasKey(x => new { x.ProductId, x.MediaId });
        builder.HasOne(x => x.Media).WithMany().HasForeignKey(x => x.MediaId).OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class ProductSpecConfiguration : IEntityTypeConfiguration<ProductSpec>
{
    public void Configure(EntityTypeBuilder<ProductSpec> builder)
    {
        builder.ToTable("ProductSpecs");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Label).HasMaxLength(255);
        builder.Property(x => x.LabelEn).HasMaxLength(255);
        builder.Property(x => x.Value).HasMaxLength(2000).IsRequired();
        builder.Property(x => x.ValueEn).HasMaxLength(2000);
    }
}

public sealed class PostConfiguration : BaseEntityConfiguration<Post, Guid>
{
    public override void Configure(EntityTypeBuilder<Post> builder)
    {
        base.Configure(builder);
        builder.ToTable("Posts");
        builder.MapPublishable();
        builder.Property(x => x.Title).HasMaxLength(Post.TitleMaxLength).IsRequired();
        builder.Property(x => x.TitleEn).HasMaxLength(Post.TitleMaxLength);
        builder.Property(x => x.Excerpt).HasMaxLength(2000);
        builder.Property(x => x.ExcerptEn).HasMaxLength(2000);
        builder.Property(x => x.ContentHtml);
        builder.Property(x => x.ContentHtmlEn);
        builder.HasIndex(x => x.Type);
        builder.HasOne(x => x.CoverMedia).WithMany().HasForeignKey(x => x.CoverMediaId).OnDelete(DeleteBehavior.NoAction);
        builder.Ignore(x => x.IsPublished);
        builder.HasMany(x => x.Categories).WithOne().HasForeignKey(x => x.PostId).OnDelete(DeleteBehavior.Cascade);
        builder.Navigation(x => x.Categories).UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}

public sealed class PostCategoryLinkConfiguration : IEntityTypeConfiguration<PostCategoryLink>
{
    public void Configure(EntityTypeBuilder<PostCategoryLink> builder)
    {
        builder.ToTable("PostCategoryLinks");
        builder.HasKey(x => new { x.PostId, x.CategoryId });
        builder.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class ProjectTypeConfiguration : BaseEntityConfiguration<ProjectType, Guid>
{
    private static readonly DateTime SeedDate = new(2026, 12, 9, 0, 0, 0, DateTimeKind.Utc);

    public override void Configure(EntityTypeBuilder<ProjectType> builder)
    {
        base.Configure(builder);
        builder.ToTable("ProjectTypes");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Name).HasMaxLength(ProjectType.NameMaxLength).IsRequired();
        builder.Property(x => x.NameEn).HasMaxLength(ProjectType.NameMaxLength);
        builder.MapSlug(x => x.Slug);
        builder.Property(x => x.SortOrder).IsRequired();
        builder.Property(x => x.IsActive).IsRequired();
        builder.HasIndex(x => new { x.IsActive, x.SortOrder });
        builder.HasMany(x => x.AreaRanges).WithOne(x => x.ProjectType).HasForeignKey(x => x.ProjectTypeId).OnDelete(DeleteBehavior.NoAction);
        builder.Navigation(x => x.AreaRanges).UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.HasData(ProjectType.SeededDefaults.Select(s => new
        {
            s.Id,
            s.Name,
            Slug = new Slug(s.Slug),
            s.SortOrder,
            IsActive = true,
            CreatedDate = SeedDate,
            CreatedBy = SystemAccount.Id,
            UpdatedDate = (DateTime?)null,
            UpdatedBy = (Guid?)null,
            Status = EntityStatus.Active,
        }));
    }
}

public sealed class ProjectAreaRangeConfiguration : BaseEntityConfiguration<ProjectAreaRange, Guid>
{
    public override void Configure(EntityTypeBuilder<ProjectAreaRange> builder)
    {
        base.Configure(builder);
        builder.ToTable("ProjectAreaRanges");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.MinSqm).HasPrecision(12, 2).IsRequired();
        builder.Property(x => x.MaxSqm).HasPrecision(12, 2).IsRequired();
        builder.Ignore(x => x.Range);
        builder.Property(x => x.SortOrder).IsRequired();
        builder.Property(x => x.IsActive).IsRequired();
        builder.HasIndex(x => new { x.ProjectTypeId, x.IsActive, x.SortOrder });

        builder.HasData(ProjectAreaRange.SeededDefaults.Select(s => new
        {
            s.Id,
            s.ProjectTypeId,
            s.MinSqm,
            s.MaxSqm,
            s.SortOrder,
            IsActive = true,
            CreatedDate = SeedDate,
            CreatedBy = SystemAccount.Id,
            UpdatedDate = (DateTime?)null,
            UpdatedBy = (Guid?)null,
            Status = EntityStatus.Active,
        }));
    }

    private static readonly DateTime SeedDate = new(2026, 12, 18, 0, 0, 0, DateTimeKind.Utc);
}

public sealed class ProjectConfiguration : BaseEntityConfiguration<Project, Guid>
{
    public override void Configure(EntityTypeBuilder<Project> builder)
    {
        base.Configure(builder);
        builder.ToTable("Projects");
        builder.MapPublishable();
        builder.Property(x => x.Title).HasMaxLength(Project.TitleMaxLength).IsRequired();
        builder.Property(x => x.TitleEn).HasMaxLength(Project.TitleMaxLength);
        builder.Property(x => x.Kind).IsRequired();
        builder.Property(x => x.Excerpt).HasMaxLength(2000);
        builder.Property(x => x.ExcerptEn).HasMaxLength(2000);
        builder.Property(x => x.ContentHtml);
        builder.Property(x => x.ContentHtmlEn);
        builder.Property(x => x.AreaSqm).HasPrecision(12, 2);
        builder.HasIndex(x => x.Kind);
        builder.HasIndex(x => x.ProjectTypeId);
        builder.HasIndex(x => x.ProjectAreaRangeId);
        builder.HasIndex(x => new { x.ProjectTypeId, x.AreaSqm });
        builder.HasIndex(x => x.SourcePostId).IsUnique().HasFilter("\"SourcePostId\" IS NOT NULL");
        builder.HasOne(x => x.CoverMedia).WithMany().HasForeignKey(x => x.CoverMediaId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.ProjectType).WithMany().HasForeignKey(x => x.ProjectTypeId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.ProjectAreaRange).WithMany().HasForeignKey(x => x.ProjectAreaRangeId).OnDelete(DeleteBehavior.SetNull);
        builder.Ignore(x => x.IsPublished);

        builder.HasMany(x => x.LegacySlugs).WithOne(x => x.Project).HasForeignKey(x => x.ProjectId).OnDelete(DeleteBehavior.Cascade);
        builder.Navigation(x => x.LegacySlugs).UsePropertyAccessMode(PropertyAccessMode.Field);
        builder.HasMany(x => x.LegacyCategories).WithOne().HasForeignKey(x => x.ProjectId).OnDelete(DeleteBehavior.Cascade);
        builder.Navigation(x => x.LegacyCategories).UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}

public sealed class ProjectLegacySlugConfiguration : IEntityTypeConfiguration<ProjectLegacySlug>
{
    public void Configure(EntityTypeBuilder<ProjectLegacySlug> builder)
    {
        builder.ToTable("ProjectLegacySlugs");
        builder.Property(x => x.Slug).HasConversion(ContentMapping.SlugConverter).HasMaxLength(Slug.MaxLength).IsRequired();
        builder.HasKey(x => x.Slug);
        builder.Property(x => x.CreatedDate).IsRequired();
        builder.HasIndex(x => x.ProjectId);
    }
}

public sealed class ProjectLegacyCategoryLinkConfiguration : IEntityTypeConfiguration<ProjectLegacyCategoryLink>
{
    public void Configure(EntityTypeBuilder<ProjectLegacyCategoryLink> builder)
    {
        builder.ToTable("ProjectLegacyCategoryLinks");
        builder.HasKey(x => new { x.ProjectId, x.CategoryId });
        builder.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class DownloadFileConfiguration : BaseEntityConfiguration<DownloadFile, Guid>
{
    public override void Configure(EntityTypeBuilder<DownloadFile> builder)
    {
        base.Configure(builder);
        builder.ToTable("DownloadFiles");
        builder.MapPublishable();
        builder.Property(x => x.Title).HasMaxLength(255).IsRequired();
        builder.Property(x => x.TitleEn).HasMaxLength(255);
        builder.Property(x => x.ExternalUrl).HasMaxLength(1000);
        builder.HasOne(x => x.CoverMedia).WithMany().HasForeignKey(x => x.CoverMediaId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.FileMedia).WithMany().HasForeignKey(x => x.FileMediaId).OnDelete(DeleteBehavior.NoAction);
        builder.Ignore(x => x.IsPublished);
        builder.Ignore(x => x.HasFile);
        builder.HasMany(x => x.Categories).WithOne().HasForeignKey(x => x.DownloadFileId).OnDelete(DeleteBehavior.Cascade);
        builder.Navigation(x => x.Categories).UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}

public sealed class DownloadFileCategoryLinkConfiguration : IEntityTypeConfiguration<DownloadFileCategoryLink>
{
    public void Configure(EntityTypeBuilder<DownloadFileCategoryLink> builder)
    {
        builder.ToTable("DownloadFileCategoryLinks");
        builder.HasKey(x => new { x.DownloadFileId, x.CategoryId });
        builder.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class BannerConfiguration : BaseEntityConfiguration<Banner, Guid>
{
    public override void Configure(EntityTypeBuilder<Banner> builder)
    {
        base.Configure(builder);
        builder.ToTable("Banners");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Title).HasMaxLength(255);
        builder.Property(x => x.TitleEn).HasMaxLength(255);
        builder.Property(x => x.LinkUrl).HasMaxLength(1000);
        builder.HasOne(x => x.Media).WithMany().HasForeignKey(x => x.MediaId).OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class VideoConfiguration : BaseEntityConfiguration<Video, Guid>
{
    public override void Configure(EntityTypeBuilder<Video> builder)
    {
        base.Configure(builder);
        // Both are empty only after the file was force-deleted from the media library (the video is then inactive).
        builder.ToTable("Videos", table => table.HasCheckConstraint("CK_Videos_Source", "NOT (\"VideoMediaId\" IS NOT NULL AND \"ExternalUrl\" IS NOT NULL)"));
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Title).HasMaxLength(255).IsRequired();
        builder.Property(x => x.TitleEn).HasMaxLength(255);
        builder.Property(x => x.ExternalUrl).HasMaxLength(2048);
        builder.HasOne(x => x.VideoMedia).WithMany().HasForeignKey(x => x.VideoMediaId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.ThumbnailMedia).WithMany().HasForeignKey(x => x.ThumbnailMediaId).OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class PartnerConfiguration : BaseEntityConfiguration<Partner, Guid>
{
    public override void Configure(EntityTypeBuilder<Partner> builder)
    {
        base.Configure(builder);
        builder.ToTable("Partners");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Name).HasMaxLength(Partner.NameMaxLength).IsRequired();
        builder.Property(x => x.WebsiteUrl).HasConversion(ContentMapping.WebsiteUrlConverter).HasMaxLength(WebsiteUrl.MaxLength);
        builder.HasIndex(x => new { x.IsActive, x.SortOrder });
        builder.HasOne(x => x.LogoMedia).WithMany().HasForeignKey(x => x.LogoMediaId).OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class TestimonialConfiguration : BaseEntityConfiguration<Testimonial, Guid>
{
    public override void Configure(EntityTypeBuilder<Testimonial> builder)
    {
        base.Configure(builder);
        builder.ToTable("Testimonials");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.AuthorName).HasMaxLength(Testimonial.AuthorNameMaxLength).IsRequired();
        builder.Property(x => x.RoleOrCompany).HasMaxLength(Testimonial.RoleMaxLength);
        builder.Property(x => x.RoleOrCompanyEn).HasMaxLength(Testimonial.RoleMaxLength);
        builder.Property(x => x.Quote).HasMaxLength(Testimonial.QuoteMaxLength).IsRequired();
        builder.Property(x => x.QuoteEn).HasMaxLength(Testimonial.QuoteMaxLength);
        builder.HasIndex(x => new { x.IsActive, x.SortOrder });
        builder.HasOne(x => x.AvatarMedia).WithMany().HasForeignKey(x => x.AvatarMediaId).OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class SiteAppearanceConfiguration : BaseEntityConfiguration<SiteAppearance, Guid>
{
    public override void Configure(EntityTypeBuilder<SiteAppearance> builder)
    {
        base.Configure(builder);
        builder.ToTable("SiteAppearances");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.FontFamily).HasMaxLength(80).IsRequired();
        builder.Property(x => x.LightPrimaryColor).HasConversion(ContentMapping.HexColorConverter).HasMaxLength(HexColor.MaxLength).IsRequired();
        builder.Property(x => x.LightBackgroundColor).HasConversion(ContentMapping.HexColorConverter).HasMaxLength(HexColor.MaxLength).IsRequired();
        builder.Property(x => x.LightTextColor).HasConversion(ContentMapping.HexColorConverter).HasMaxLength(HexColor.MaxLength).IsRequired();
        builder.Property(x => x.DarkPrimaryColor).HasConversion(ContentMapping.HexColorConverter).HasMaxLength(HexColor.MaxLength).IsRequired();
        builder.Property(x => x.DarkBackgroundColor).HasConversion(ContentMapping.HexColorConverter).HasMaxLength(HexColor.MaxLength).IsRequired();
        builder.Property(x => x.DarkTextColor).HasConversion(ContentMapping.HexColorConverter).HasMaxLength(HexColor.MaxLength).IsRequired();
        builder.HasOne(x => x.LightLogoMedia).WithMany().HasForeignKey(x => x.LightLogoMediaId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.DarkLogoMedia).WithMany().HasForeignKey(x => x.DarkLogoMediaId).OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class ContactMessageConfiguration : BaseEntityConfiguration<ContactMessage, Guid>
{
    public override void Configure(EntityTypeBuilder<ContactMessage> builder)
    {
        base.Configure(builder);
        builder.ToTable("ContactMessages");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.FullName).HasMaxLength(150).IsRequired();
        builder.Property(x => x.Email).HasMaxLength(150).IsRequired();
        builder.Property(x => x.Phone).HasMaxLength(30);
        builder.Property(x => x.Company).HasMaxLength(200);
        builder.Property(x => x.Message).HasMaxLength(4000);
        builder.Property(x => x.SourcePage).HasMaxLength(500);
        builder.Property(x => x.IpHash).HasMaxLength(64);
        builder.Property(x => x.UserAgent).HasMaxLength(500);
        builder.HasIndex(x => new { x.MessageStatus, x.CreatedDate });
    }
}
