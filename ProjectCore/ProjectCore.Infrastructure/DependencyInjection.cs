using System;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Common.Content;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Interfaces.AuditRepository;
using ProjectCore.Domain.Interfaces.AuthRepository;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Domain.Interfaces.PermissionRepository;
using ProjectCore.Domain.Interfaces.UserRepository;
using ProjectCore.Domain.Interfaces.RoleRepository;
using ProjectCore.Infrastructure.Configuration;
using ProjectCore.Infrastructure.Mailing;
using ProjectCore.Infrastructure.Repositories.Auth;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Infrastructure.Persistence.Interceptors;
using ProjectCore.Infrastructure.Repositories;
using ProjectCore.Infrastructure.Repositories.Content;
using ProjectCore.Infrastructure.Security;
using ProjectCore.Infrastructure.Services;

namespace ProjectCore.Infrastructure
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddInfrastructure(
            this IServiceCollection services,
            IConfiguration configuration,
            string? contentRootPath = null)
        {
            services.AddScoped<AuditSaveChangesInterceptor>(sp =>
                new AuditSaveChangesInterceptor(sp.GetService<ICurrentUserContext>()));

            services.AddDbContext<ApplicationDbContext>((sp, options) =>
                options.UseNpgsql(
                    PostgresConnectionString.Resolve(configuration),
                    b => b.MigrationsAssembly("ProjectCore.Infrastructure"))
                .AddInterceptors(sp.GetRequiredService<AuditSaveChangesInterceptor>()));

            services.AddScoped<IUserRepository, UserRepository>();
            services.AddScoped<IRoleRepository, RoleRepository>();
            services.AddScoped<IPermissionRepository, PermissionRepository>();
            services.AddScoped<IUnitOfWork, UnitOfWork>();
            services.AddScoped<IDatabaseMigrator, EfDatabaseMigrator>();
            services.AddScoped<IAuditLogRepository, AuditLogRepository>();
            services.AddScoped<IAuditLogger>(sp =>
                new AuditLogger(sp.GetRequiredService<ApplicationDbContext>(), sp.GetService<ICurrentUserContext>()));
            services.AddScoped<IPermissionQueryRepository, PermissionQueryRepository>();
            services.AddScoped<IPasswordHasher, BCryptPasswordHasher>();

            // ===== Auth flows: refresh / reset tokens, SMTP email =====
            services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();
            services.AddScoped<IPasswordResetTokenRepository, PasswordResetTokenRepository>();
            services.AddSingleton<IAuthFlowConfig>(
                configuration.GetSection("AuthFlow").Get<AuthFlowConfig>() ?? new AuthFlowConfig());

            var smtpOptions = configuration.GetSection("Smtp").Get<SmtpOptions>() ?? new SmtpOptions();
            services.AddSingleton(smtpOptions);
            if (smtpOptions.IsConfigured)
                services.AddSingleton<IEmailTransport, SmtpEmailTransport>();
            else
                services.AddSingleton<IEmailTransport, LogOnlyEmailTransport>();
            services.AddSingleton<QueuedEmailSender>();
            services.AddSingleton<IEmailSender>(sp => sp.GetRequiredService<QueuedEmailSender>());
            services.AddHostedService<EmailDispatcher>();
            services.AddHostedService<AuthTokenCleanupService>();

            // ===== Content (CMS) =====
            services.AddScoped<IMediaRepository, MediaRepository>();
            services.AddScoped<IProductCategoryRepository, ProductCategoryRepository>();
            services.AddScoped<IPostCategoryRepository, PostCategoryRepository>();
            services.AddScoped<IDownloadCategoryRepository, DownloadCategoryRepository>();
            services.AddScoped<IProductRepository, ProductRepository>();
            services.AddScoped<IPostRepository, PostRepository>();
            services.AddScoped<IProjectRepository, ProjectRepository>();
            services.AddScoped<IProjectTypeRepository, ProjectTypeRepository>();
            services.AddScoped<IProjectAreaRangeRepository, ProjectAreaRangeRepository>();
            services.AddScoped<IProjectMigrationStore, ProjectMigrationStore>();
            services.AddScoped<IDownloadFileRepository, DownloadFileRepository>();
            services.AddScoped<IBannerRepository, BannerRepository>();
            services.AddScoped<IVideoRepository, VideoRepository>();
            services.AddScoped<IPartnerRepository, PartnerRepository>();
            services.AddScoped<ITestimonialRepository, TestimonialRepository>();
            services.AddScoped<ISiteAppearanceRepository, SiteAppearanceRepository>();
            services.AddScoped<IContactMessageRepository, ContactMessageRepository>();

            services.AddMemoryCache();
            services.AddSingleton<IRecentActionGuard, MemoryRecentActionGuard>();
            services.AddSingleton<ProjectCore.Application.Interfaces.IHtmlSanitizer, GanssHtmlSanitizer>();
            services.AddSingleton<IHtmlTranslationProcessor, HtmlTranslationProcessor>();

            var translationOptions = configuration.GetSection(TranslationOptions.SectionName).Get<TranslationOptions>() ?? new TranslationOptions();
            services.AddSingleton(translationOptions);
            services.AddSingleton<IContentTranslator>(sp =>
            {
                var opts = sp.GetRequiredService<TranslationOptions>();
                var handler = new SocketsHttpHandler { PooledConnectionLifetime = TimeSpan.FromMinutes(2) };
                var client = new HttpClient(handler) { Timeout = TimeSpan.FromSeconds(opts.EffectiveTimeoutSeconds + 5) };
                return new HttpContentTranslator(client, opts, sp.GetRequiredService<Microsoft.Extensions.Logging.ILogger<HttpContentTranslator>>());
            });

            // File storage: Storage:Provider = "R2" (Cloudflare R2 / S3) or "Local" (default).
            var storageProvider = (Environment.GetEnvironmentVariable("STORAGE_PROVIDER")
                ?? configuration["Storage:Provider"]
                ?? "Local").Trim();

            if (storageProvider.Equals("R2", StringComparison.OrdinalIgnoreCase)
                || storageProvider.Equals("S3", StringComparison.OrdinalIgnoreCase))
            {
                var r2Options = new R2StorageOptions
                {
                    AccountId = Environment.GetEnvironmentVariable("R2_ACCOUNT_ID") ?? configuration["Storage:R2:AccountId"],
                    Endpoint = Environment.GetEnvironmentVariable("R2_ENDPOINT") ?? configuration["Storage:R2:Endpoint"],
                    BucketName = Environment.GetEnvironmentVariable("R2_BUCKET_NAME") ?? configuration["Storage:R2:BucketName"],
                    AccessKeyId = Environment.GetEnvironmentVariable("R2_ACCESS_KEY_ID") ?? configuration["Storage:R2:AccessKeyId"],
                    SecretAccessKey = Environment.GetEnvironmentVariable("R2_SECRET_ACCESS_KEY") ?? configuration["Storage:R2:SecretAccessKey"],
                    PublicBaseUrl = Environment.GetEnvironmentVariable("R2_PUBLIC_BASE_URL") ?? configuration["Storage:R2:PublicBaseUrl"],
                };
                var s3Storage = new S3FileStorage(r2Options);
                services.AddSingleton<IFileStorage>(s3Storage);
                services.AddSingleton(new FileStorageServingOptions(
                    FileStorageServingMode.ExternalRedirect,
                    RedirectBaseUrl: s3Storage.PublicBaseUrl));
                MediaRules.ConfigurePublicUrlPrefix(s3Storage.PublicBaseUrl);
            }
            else
            {
                // Uploads folder: Storage:UploadsPath (absolute, or relative to the content root). Default: "<content root>/uploads".
                var uploadsPath = configuration["Storage:UploadsPath"];
                if (string.IsNullOrWhiteSpace(uploadsPath)) uploadsPath = "uploads";
                if (!Path.IsPathRooted(uploadsPath))
                    uploadsPath = Path.Combine(contentRootPath ?? Directory.GetCurrentDirectory(), uploadsPath);
                var fileStorage = new LocalFileStorage(uploadsPath);
                services.AddSingleton<IFileStorage>(fileStorage);
                services.AddSingleton(new FileStorageServingOptions(
                    FileStorageServingMode.LocalDirectory,
                    LocalRootPath: fileStorage.RootPath));
                MediaRules.ConfigurePublicUrlPrefix(null);
            }

            var maxUploadMb = long.TryParse(configuration["Storage:MaxUploadSizeMB"], out var mb) && mb > 0 ? mb : 100;
            services.AddSingleton<IMediaUploadConfig>(new MediaUploadConfig { MaxFileSizeBytes = maxUploadMb * 1024 * 1024 });
            // Đăng ký configuration từ appsettings/.env
            // Đọc từ environment variables (ưu tiên) hoặc appsettings
            services.AddSingleton<IAdminSeedConfig>(sp =>
            {
                var config = new AdminSeedConfig
                {
                    UserName = Environment.GetEnvironmentVariable("ADMIN_USERNAME") 
                        ?? configuration["AdminSeed:UserName"] 
                        ?? throw new InvalidOperationException("AdminSeed:UserName is required"),
                    Email = Environment.GetEnvironmentVariable("ADMIN_EMAIL") 
                        ?? configuration["AdminSeed:Email"] 
                        ?? throw new InvalidOperationException("AdminSeed:Email is required"),
                    Password = Environment.GetEnvironmentVariable("ADMIN_PASSWORD") 
                        ?? configuration["AdminSeed:Password"] 
                        ?? throw new InvalidOperationException("AdminSeed:Password is required"),
                    FullName = Environment.GetEnvironmentVariable("ADMIN_FULLNAME") 
                        ?? configuration["AdminSeed:FullName"]
                };
                return config;
            });

            services.AddSingleton<IAdminRoleSeedConfig>(sp =>
            {
                var config = new AdminRoleSeedConfig
                {
                    Name = Environment.GetEnvironmentVariable("ADMIN_ROLE_NAME") 
                        ?? configuration["AdminRole:Name"] 
                        ?? "ADMIN",
                    Description = Environment.GetEnvironmentVariable("ADMIN_ROLE_DESCRIPTION") 
                        ?? configuration["AdminRole:Description"]
                };
                return config;
            });

            return services;
        }
    }
}
