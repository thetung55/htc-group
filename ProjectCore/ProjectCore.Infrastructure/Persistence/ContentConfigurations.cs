using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using ProjectCore.Domain.Entities.Content;
using ProjectCore.Domain.ValueObjects.Content;

namespace ProjectCore.Infrastructure.Persistence;

internal static class ContentMapping
{
    public static readonly ValueConverter<Slug, string> SlugConverter = new(s => s.Value, v => new Slug(v));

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
        builder.Property(x => x.SeoDescription).HasMaxLength(500);
        builder.HasIndex(x => x.LegacyId).IsUnique().HasFilter("\"LegacyId\" IS NOT NULL");
        builder.HasIndex(x => new { x.PublishStatus, x.PublishedAt });
    }

    public static void MapCategory<T>(this EntityTypeBuilder<T> builder, string table) where T : CategoryBase
    {
        builder.ToTable(table);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Name).HasMaxLength(CategoryBase.NameMaxLength).IsRequired();
        builder.MapSlug(x => x.Slug);
        builder.Property(x => x.Description).HasMaxLength(2000);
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
        builder.Property(x => x.ShortDescription).HasMaxLength(2000);
        builder.Property(x => x.ContentHtml);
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
        builder.Property(x => x.Value).HasMaxLength(2000).IsRequired();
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
        builder.Property(x => x.Excerpt).HasMaxLength(2000);
        builder.Property(x => x.ContentHtml);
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

public sealed class DownloadFileConfiguration : BaseEntityConfiguration<DownloadFile, Guid>
{
    public override void Configure(EntityTypeBuilder<DownloadFile> builder)
    {
        base.Configure(builder);
        builder.ToTable("DownloadFiles");
        builder.MapPublishable();
        builder.Property(x => x.Title).HasMaxLength(255).IsRequired();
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
        builder.Property(x => x.LinkUrl).HasMaxLength(1000);
        builder.HasOne(x => x.Media).WithMany().HasForeignKey(x => x.MediaId).OnDelete(DeleteBehavior.NoAction);
    }
}

public sealed class VideoConfiguration : BaseEntityConfiguration<Video, Guid>
{
    public override void Configure(EntityTypeBuilder<Video> builder)
    {
        base.Configure(builder);
        builder.ToTable("Videos");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Title).HasMaxLength(255).IsRequired();
        builder.HasOne(x => x.VideoMedia).WithMany().HasForeignKey(x => x.VideoMediaId).OnDelete(DeleteBehavior.NoAction);
        builder.HasOne(x => x.ThumbnailMedia).WithMany().HasForeignKey(x => x.ThumbnailMediaId).OnDelete(DeleteBehavior.NoAction);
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
