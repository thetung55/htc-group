using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.UseCases.Permissions.Scan;
using ProjectCore.Domain.Errors;
using ProjectCore.Presentation.API.Authentication;
using ProjectCore.Presentation.API.Models.Responses;
using ProjectCore.Presentation.API.Permissions;
using ProjectCore.Presentation.API.Security;
using ProjectCore.Presentation.API.Validation;
using Serilog;

namespace ProjectCore.Presentation.API.Extensions;

public static class PresentationServiceExtensions
{
    public const string NextJsCorsPolicy = "NextJs";

    public static IServiceCollection AddPresentation(
        this IServiceCollection services,
        IConfiguration configuration,
        IHostEnvironment environment)
    {
        var jwtSecretKey = configuration["JwtSettings:SecretKey"]!;

        AddApiControllers(services);
        AddSwaggerDocumentation(services);
        AddJwtAuthentication(services, configuration, jwtSecretKey);
        AddReverseProxyHeaders(services);
        AddCorsPolicy(services, configuration, environment);
        AddApiRateLimiting(services, jwtSecretKey);

        services.AddScoped<ICurrentUserContext, HttpCurrentUserContext>();
        services.AddScoped<IJwtTokenService, JwtTokenService>();
        services.AddScoped<IPermissionScanner, ApiPermissionScanner>();

        return services;
    }

    private static void AddApiControllers(IServiceCollection services)
    {
        services.AddControllers(options =>
            {
                // Every [Authorize] action also requires the permission CONTROLLER.ACTION (see Permissions/).
                options.Filters.Add<PermissionAuthorizationFilter>();
                // Vietnamese validation messages with error codes (Validation/ValidationMessages.cs).
                ValidationMessages.Configure(options);
            })
            // Enums as names in JSON ("Published", "News"); numbers are still accepted on input.
            .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()))
            .ConfigureApiBehaviorOptions(options =>
            {
                // Field-level Vietnamese errors: { errorCode: 1001, errors: [{ field, code, message }] }
                options.InvalidModelStateResponseFactory = context =>
                    new BadRequestObjectResult(ValidationMessages.ToResponse(context.ModelState));
            });
    }

    private static void AddSwaggerDocumentation(IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo
            {
                Title = "ProjectCore API",
                Version = "v1",
                Description = "API for ProjectCore - User & Role Management",
            });

            options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Name = "Authorization",
                Type = SecuritySchemeType.Http,
                Scheme = "Bearer",
                BearerFormat = "JWT",
                In = ParameterLocation.Header,
                Description = "Enter your JWT token",
            });

            options.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                {
                    new OpenApiSecurityScheme
                    {
                        Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" },
                    },
                    Array.Empty<string>()
                },
            });
        });
    }

    private static void AddJwtAuthentication(
        IServiceCollection services,
        IConfiguration configuration,
        string secretKey)
    {
        var jwtSettings = configuration.GetSection("JwtSettings");
        services.Configure<JwtSettings>(jwtSettings);

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));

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
                ValidIssuer = jwtSettings["Issuer"],
                ValidAudience = jwtSettings["Audience"],
                IssuerSigningKey = key,
                ClockSkew = TimeSpan.Zero,
            };

            // 401/403 produced by [Authorize] use the same envelope as every other error.
            options.Events = new JwtBearerEvents
            {
                OnChallenge = async context =>
                {
                    context.HandleResponse();
                    if (context.Response.HasStarted) return;
                    context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                    await context.Response.WriteAsJsonAsync(ApiResponse.Fail(ErrorCodes.Auth.Unauthenticated));
                },
                OnForbidden = async context =>
                {
                    if (context.Response.HasStarted) return;
                    context.Response.StatusCode = StatusCodes.Status403Forbidden;
                    await context.Response.WriteAsJsonAsync(ApiResponse.Fail(
                        ErrorCodes.Auth.PermissionDenied,
                        "Bạn không có quyền thực hiện thao tác này."));
                },
            };
        });

        services.AddAuthorization();
        services.AddHttpContextAccessor();
    }

    private static void AddReverseProxyHeaders(IServiceCollection services)
    {
        // Reverse proxy: Cloud Run / Render / Nginx / Azure.
        services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
            // Cloud proxies sit on dynamic internal IPs, so clear the loopback-only defaults.
            options.KnownNetworks.Clear();
            options.KnownProxies.Clear();
        });
    }

    private static void AddCorsPolicy(
        IServiceCollection services,
        IConfiguration configuration,
        IHostEnvironment environment)
    {
        var allowedOrigins = configuration
            .GetSection("Cors:AllowedOrigins")
            .Get<string[]>()
            ?.Select(o => o.Trim().TrimEnd('/'))
            .Where(o => !string.IsNullOrEmpty(o))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();

        if (allowedOrigins is null or { Length: 0 })
        {
            if (!environment.IsDevelopment())
            {
                Log.Warning("Cors:AllowedOrigins is not configured — falling back to localhost:3000 only. Production frontend calls will be blocked.");
            }

            allowedOrigins = ["http://localhost:3000", "https://localhost:3000"];
        }

        services.AddCors(options =>
        {
            options.AddPolicy(NextJsCorsPolicy, policy =>
                policy.WithOrigins(allowedOrigins)
                      .AllowAnyHeader()
                      .AllowAnyMethod()
                      .AllowCredentials());
        });
    }

    private static void AddApiRateLimiting(IServiceCollection services, string secretKey)
    {
        ClientFingerprint.Configure(secretKey);

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = async (context, ct) =>
            {
                await context.HttpContext.Response.WriteAsJsonAsync(
                    ApiResponse.Fail(ErrorCodes.Common.TooManyRequests),
                    ct);
            };

            options.AddPolicy(RateLimitPolicies.ContactForm, http => RateLimitPartition.GetFixedWindowLimiter(
                ClientFingerprint.ClientIp(http),
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(10), QueueLimit = 0 }));

            options.AddPolicy(RateLimitPolicies.Counter, http => RateLimitPartition.GetFixedWindowLimiter(
                ClientFingerprint.ClientIp(http),
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 60, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));

            options.AddPolicy(RateLimitPolicies.AuthLogin, http => RateLimitPartition.GetFixedWindowLimiter(
                ClientFingerprint.ClientIp(http),
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(5), QueueLimit = 0 }));

            options.AddPolicy(RateLimitPolicies.AuthPasswordReset, http => RateLimitPartition.GetFixedWindowLimiter(
                ClientFingerprint.ClientIp(http),
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(15), QueueLimit = 0 }));
        });
    }
}
