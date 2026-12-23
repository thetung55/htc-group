using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProjectCore.Domain.Entities;

namespace ProjectCore.Infrastructure.Persistence;

public sealed class SystemSettingsConfiguration : BaseEntityConfiguration<SystemSettings, Guid>
{
    public override void Configure(EntityTypeBuilder<SystemSettings> builder)
    {
        base.Configure(builder);
        builder.ToTable("SystemSettings");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.FacebookAutoPublish).IsRequired();
    }
}
