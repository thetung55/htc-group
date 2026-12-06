using Microsoft.EntityFrameworkCore;
using ProjectCore.Domain.Entities;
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
        public DbSet<DownloadFile> DownloadFiles => Set<DownloadFile>();
        public DbSet<DownloadFileCategoryLink> DownloadFileCategoryLinks => Set<DownloadFileCategoryLink>();
        public DbSet<Banner> Banners => Set<Banner>();
        public DbSet<Video> Videos => Set<Video>();
        public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.ApplyConfigurationsFromAssembly(
                typeof(ApplicationDbContext).Assembly);
            base.OnModelCreating(modelBuilder);
        }
    }
}
