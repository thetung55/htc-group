using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using ProjectCore.Application.Abstractions.Authentication;
using ProjectCore.Application.Abstractions.Clock;
using ProjectCore.Application.Common.Configuration;
using ProjectCore.Application.Common.Security;
using ProjectCore.Application.Interfaces;
using ProjectCore.Domain.Abstractions;
using ProjectCore.Domain.Interfaces.AuditRepository;
using ProjectCore.Domain.Interfaces.AuthRepository;
using ProjectCore.Domain.Interfaces.Content;
using ProjectCore.Domain.Interfaces.PermissionRepository;
using ProjectCore.Domain.Interfaces.RoleRepository;
using ProjectCore.Domain.Interfaces.UserRepository;
using ProjectCore.Infrastructure.Authentication;
using ProjectCore.Infrastructure.Clock;
using ProjectCore.Infrastructure.Configuration;
using ProjectCore.Infrastructure.HealthChecks;
using ProjectCore.Infrastructure.Mailing;
using ProjectCore.Infrastructure.Persistence;
using ProjectCore.Infrastructure.Persistence.Interceptors;
using ProjectCore.Infrastructure.Repositories;
using ProjectCore.Infrastructure.Repositories.Auth;
using ProjectCore.Infrastructure.Repositories.Content;
using ProjectCore.Infrastructure.Security;
using ProjectCore.Infrastructure.Services;

namespace ProjectCore.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration,
        string? contentRootPath = null)
    {
        var connectionString = PostgresConnectionString.Resolve(configuration);

        services.AddSingleton<IDateTimeProvider, DateTimeProvider>();

        AddPersistence(services, connectionString);
        AddAuthentication(services, configuration);
        AddAuthorization(services);
        AddMailing(services, configuration);
        AddContentServices(services, configuration);
        AddFacebookImport(services, configuration);
        AddAuditLogCleanup(services, configuration);
        AddFileStorage(services, configuration, contentRootPath);
        AddBootstrapOptions(services, configuration);
        AddHealthChecks(services, connectionString);

        return services;
    }

    private static void AddPersistence(IServiceCollection services, string connectionString)
    {
        services.AddScoped<AuditSaveChangesInterceptor>(sp =>
            new AuditSaveChangesInterceptor(sp.GetService<ICurrentUserContext>()));
        services.AddScoped<IAuditChangeState>(sp => sp.GetRequiredService<AuditSaveChangesInterceptor>());
        services.AddScoped<DomainEventDispatchInterceptor>();

        services.AddDbContext<ApplicationDbContext>((sp, options) =>
            options.UseNpgsql(
                connectionString,
                b => b.MigrationsAssembly("ProjectCore.Infrastructure"))
            .AddInterceptors(
                sp.GetRequiredService<AuditSaveChangesInterceptor>(),
                sp.GetRequiredService<DomainEventDispatchInterceptor>()));

        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddScoped<IDatabaseMigrator, EfDatabaseMigrator>();

        // Core identity & audit repositories
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IRoleRepository, RoleRepository>();
        services.AddScoped<IPermissionRepository, PermissionRepository>();
        services.AddScoped<IPermissionQueryRepository, PermissionQueryRepository>();
        services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();
        services.AddScoped<IPasswordResetTokenRepository, PasswordResetTokenRepository>();
        services.AddScoped<IAuditLogRepository, AuditLogRepository>();
        services.AddScoped<IAuditLogger>(sp =>
            new AuditLogger(sp.GetRequiredService<ApplicationDbContext>(), sp.GetService<ICurrentUserContext>()));

        // Content (CMS) repositories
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
        services.AddScoped<IFacebookPostImportRepository, FacebookPostImportRepository>();
    }

    private static void AddAuthentication(IServiceCollection services, IConfiguration configuration)
    {
        var jwtSection = configuration.GetSection(JwtSettings.SectionName);
        services.Configure<JwtSettings>(jwtSection);

        var secretKey = jwtSection["SecretKey"]!;
        var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));

        services.AddAuthentication(options =>
        {
            options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
            options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        })
        .AddJwtBearer(options =>
        {
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = jwtSection["Issuer"],
                ValidAudience = jwtSection["Audience"],
                IssuerSigningKey = signingKey,
                ClockSkew = TimeSpan.Zero,
            };
        });

        services.AddScoped<IJwtTokenService, JwtTokenService>();
        services.AddScoped<IPasswordHasher, BCryptPasswordHasher>();

        services.AddSingleton<IAuthFlowConfig>(
            configuration.GetSection("AuthFlow").Get<AuthFlowConfig>() ?? new AuthFlowConfig());
        services.AddHostedService<AuthTokenCleanupService>();
    }

    private static void AddAuthorization(IServiceCollection services)
    {
        services.AddAuthorization();
    }

    private static void AddMailing(IServiceCollection services, IConfiguration configuration)
    {
        var smtpOptions = configuration.GetSection("Smtp").Get<SmtpOptions>() ?? new SmtpOptions();
        services.AddSingleton(smtpOptions);

        if (smtpOptions.IsConfigured)
            services.AddSingleton<IEmailTransport, SmtpEmailTransport>();
        else
            services.AddSingleton<IEmailTransport, LogOnlyEmailTransport>();

        services.AddSingleton<QueuedEmailSender>();
        services.AddSingleton<IEmailSender>(sp => sp.GetRequiredService<QueuedEmailSender>());
        services.AddHostedService<EmailDispatcher>();
    }

    private static void AddContentServices(IServiceCollection services, IConfiguration configuration)
    {
        services.AddMemoryCache();
        services.AddSingleton<IRecentActionGuard, MemoryRecentActionGuard>();
        services.AddSingleton<IHtmlSanitizer, GanssHtmlSanitizer>();
        services.AddSingleton<IHtmlTranslationProcessor, HtmlTranslationProcessor>();

        var translationOptions = configuration.GetSection(TranslationOptions.SectionName).Get<TranslationOptions>()
            ?? new TranslationOptions();
        services.AddSingleton(translationOptions);

        services.AddHttpClient<IContentTranslator, HttpContentTranslator>(client =>
        {
            client.Timeout = TimeSpan.FromSeconds(translationOptions.EffectiveTimeoutSeconds + 5);
        })
        .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
        {
            PooledConnectionLifetime = TimeSpan.FromMinutes(2),
        });
    }

    private static void AddFacebookImport(IServiceCollection services, IConfiguration configuration)
    {
        var options = configuration.GetSection(FacebookOptions.SectionName).Get<FacebookOptions>() ?? new FacebookOptions();
        services.AddSingleton(options);
        services.AddHttpClient<IFacebookGraphClient, FacebookGraphClient>(client => client.Timeout = TimeSpan.FromSeconds(30));

        if (options.IsConfigured)
            services.AddHostedService<FacebookImportService>();
    }

    private static void AddAuditLogCleanup(IServiceCollection services, IConfiguration configuration)
    {
        var options = configuration.GetSection(AuditLogCleanupOptions.SectionName).Get<AuditLogCleanupOptions>()
            ?? new AuditLogCleanupOptions();
        services.AddSingleton(options.EnsureValid());
        services.AddHostedService<AuditLogCleanupService>();
    }

    private static void AddFileStorage(
        IServiceCollection services,
        IConfiguration configuration,
        string? contentRootPath)
    {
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
            services.AddSingleton<IMediaUrlResolver>(new MediaUrlResolver(s3Storage.PublicBaseUrl));
            services.AddSingleton(new FileStorageServingOptions(
                FileStorageServingMode.ExternalRedirect,
                RedirectBaseUrl: s3Storage.PublicBaseUrl));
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
            services.AddSingleton<IMediaUrlResolver>(new MediaUrlResolver(null));
            services.AddSingleton(new FileStorageServingOptions(
                FileStorageServingMode.LocalDirectory,
                LocalRootPath: fileStorage.RootPath));
        }

        var maxUploadMb = long.TryParse(configuration["Storage:MaxUploadSizeMB"], out var mb) && mb > 0 ? mb : 100;
        services.AddSingleton<IMediaUploadConfig>(new MediaUploadConfig { MaxFileSizeBytes = maxUploadMb * 1024 * 1024 });
    }

    private static void AddBootstrapOptions(IServiceCollection services, IConfiguration configuration)
    {
        services.AddSingleton<IAdminSeedConfig>(_ => new AdminSeedConfig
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
                ?? configuration["AdminSeed:FullName"],
        });

        services.AddSingleton<IAdminRoleSeedConfig>(_ => new AdminRoleSeedConfig
        {
            Name = Environment.GetEnvironmentVariable("ADMIN_ROLE_NAME")
                ?? configuration["AdminRole:Name"]
                ?? "ADMIN",
            Description = Environment.GetEnvironmentVariable("ADMIN_ROLE_DESCRIPTION")
                ?? configuration["AdminRole:Description"],
        });
    }

    private static void AddHealthChecks(IServiceCollection services, string connectionString)
    {
        services.AddHealthChecks()
            .AddCheck("postgresql", new PostgresHealthCheck(connectionString), tags: ["db", "ready"]);
    }
}
