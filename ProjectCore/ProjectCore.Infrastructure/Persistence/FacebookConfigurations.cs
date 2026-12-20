using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProjectCore.Domain.Entities.Content;

namespace ProjectCore.Infrastructure.Persistence;

public sealed class FacebookPostImportConfiguration : IEntityTypeConfiguration<FacebookPostImport>
{
    public void Configure(EntityTypeBuilder<FacebookPostImport> builder)
    {
        builder.ToTable("FacebookPostImports");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.FacebookPostId).HasMaxLength(FacebookPostImport.FacebookPostIdMaxLength).IsRequired();
        builder.HasIndex(x => x.FacebookPostId).IsUnique();
        builder.Property(x => x.LastError).HasMaxLength(FacebookPostImport.LastErrorMaxLength);
        builder.HasIndex(x => new { x.Status, x.NextAttemptAt });
        builder.Ignore(x => x.IsLastAttempt);
        // PostgreSQL system column: if two API instances import the same post, the second save fails instead of creating a duplicate.
        builder.Property<uint>("xmin").IsRowVersion();
        builder.HasOne(x => x.Post).WithMany().HasForeignKey(x => x.PostId).OnDelete(DeleteBehavior.SetNull);
    }
}
