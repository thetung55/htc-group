using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using ProjectCore.Domain.Entities;
using ProjectCore.Domain.Entities.Audit;
using ProjectCore.Domain.Entities.Auth;
using ProjectCore.Domain.Entities.Content;


namespace ProjectCore.Infrastructure.Persistence
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(
        DbContextOptions<ApplicationDbContext> options)
        : base(options)
        {
        }
        public DbSet<User> Users => Set<User>();
        public DbSet<UserRole> UserRoles => Set<UserRole>();

        public DbSet<Role> Roles => Set<Role>();
        public DbSet<Permission> Permissions => Set<Permission>();

        public DbSet<RolePermission> RolePermissions => Set<RolePermission>();

        // ===== Auth =====
        public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
        public DbSet<PasswordResetToken> PasswordResetTokens => Set<PasswordResetToken>();

        // ===== Audit =====
        public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

        // ===== Content (CMS) =====
        public DbSet<Media> Media => Set<Media>();
        public DbSet<ProductCategory> ProductCategories => Set<ProductCategory>();
        public DbSet<PostCategory> PostCategories => Set<PostCategory>();
        public DbSet<DownloadCategory> DownloadCategories => Set<DownloadCategory>();
        public DbSet<Product> Products => Set<Product>();
        public DbSet<ProductCategoryLink> ProductCategoryLinks => Set<ProductCategoryLink>();
        public DbSet<ProductImage> ProductImages => Set<ProductImage>();
        public DbSet<Post> Posts => Set<Post>();
        public DbSet<PostCategoryLink> PostCategoryLinks => Set<PostCategoryLink>();
        public DbSet<ProjectType> ProjectTypes => Set<ProjectType>();
        public DbSet<ProjectAreaRange> ProjectAreaRanges => Set<ProjectAreaRange>();
        public DbSet<Project> Projects => Set<Project>();
        public DbSet<ProjectLegacySlug> ProjectLegacySlugs => Set<ProjectLegacySlug>();
        public DbSet<ProjectLegacyCategoryLink> ProjectLegacyCategoryLinks => Set<ProjectLegacyCategoryLink>();
        public DbSet<DownloadFile> DownloadFiles => Set<DownloadFile>();
        public DbSet<DownloadFileCategoryLink> DownloadFileCategoryLinks => Set<DownloadFileCategoryLink>();
        public DbSet<Banner> Banners => Set<Banner>();
        public DbSet<Video> Videos => Set<Video>();
        public DbSet<Partner> Partners => Set<Partner>();
        public DbSet<Testimonial> Testimonials => Set<Testimonial>();
        public DbSet<SiteAppearance> SiteAppearances => Set<SiteAppearance>();
        public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();
        public DbSet<FacebookPostImport> FacebookPostImports => Set<FacebookPostImport>();
        public DbSet<SystemSettings> SystemSettings => Set<SystemSettings>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Case-insensitive text (UserName, Email, Role name) — same behaviour as the former SQL Server CI collation.
            modelBuilder.HasPostgresExtension("citext");

            modelBuilder.ApplyConfigurationsFromAssembly(
                typeof(ApplicationDbContext).Assembly);
            base.OnModelCreating(modelBuilder);
        }

        protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
        {
            // PostgreSQL "timestamp with time zone" only accepts UTC DateTime values.
            // All dates are stored as UTC; values without a Kind are treated as UTC (as SQL Server datetime2 did).
            configurationBuilder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
            configurationBuilder.Properties<DateTime?>().HaveConversion<NullableUtcDateTimeConverter>();
        }
    }

    internal sealed class UtcDateTimeConverter() : ValueConverter<DateTime, DateTime>(
        v => v.Kind == DateTimeKind.Utc ? v : v.Kind == DateTimeKind.Local ? v.ToUniversalTime() : DateTime.SpecifyKind(v, DateTimeKind.Utc),
        v => DateTime.SpecifyKind(v, DateTimeKind.Utc));

    internal sealed class NullableUtcDateTimeConverter() : ValueConverter<DateTime?, DateTime?>(
        v => v == null ? v : v.Value.Kind == DateTimeKind.Utc ? v : v.Value.Kind == DateTimeKind.Local ? v.Value.ToUniversalTime() : DateTime.SpecifyKind(v.Value, DateTimeKind.Utc),
        v => v == null ? v : DateTime.SpecifyKind(v.Value, DateTimeKind.Utc));
}
