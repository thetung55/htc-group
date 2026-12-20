using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProjectCore.Domain.Entities.Audit;

namespace ProjectCore.Infrastructure.Persistence;

public sealed class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> builder)
    {
        builder.ToTable("AuditLogs");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.UserId);
        builder.Property(x => x.UserName).HasMaxLength(AuditLog.MaxUserNameLength);
        builder.Property(x => x.ActorType)
            .HasConversion<string>()
            .HasMaxLength(16)
            .IsRequired();
        builder.Property(x => x.Source).HasMaxLength(AuditLog.MaxSourceLength);
        builder.Property(x => x.Action)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();
        builder.Property(x => x.EntityName)
            .HasMaxLength(AuditLog.MaxEntityNameLength)
            .IsRequired();
        builder.Property(x => x.EntityId).HasMaxLength(AuditLog.MaxEntityIdLength);

        builder.Property(x => x.OldValues).HasColumnType("jsonb");
        builder.Property(x => x.NewValues).HasColumnType("jsonb");
        builder.Property(x => x.ChangedColumns).HasColumnType("jsonb");

        builder.Property(x => x.IpAddress).HasMaxLength(AuditLog.MaxIpAddressLength);
        builder.Property(x => x.UserAgent).HasMaxLength(AuditLog.MaxUserAgentLength);
        builder.Property(x => x.RequestPath).HasMaxLength(AuditLog.MaxRequestPathLength);
        builder.Property(x => x.HttpMethod).HasMaxLength(AuditLog.MaxHttpMethodLength);
        builder.Property(x => x.TraceId).HasMaxLength(AuditLog.MaxTraceIdLength);
        builder.Property(x => x.CreatedAt).IsRequired();

        builder.HasIndex(x => x.CreatedAt).IsDescending();
        builder.HasIndex(x => new { x.UserId, x.CreatedAt }).IsDescending(false, true);
        builder.HasIndex(x => new { x.EntityName, x.EntityId });
        builder.HasIndex(x => new { x.Action, x.CreatedAt }).IsDescending(false, true);
        builder.HasIndex(x => x.TraceId);
    }
}
