using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProjectCore.Infrastructure.Migrations
{
    /// <summary>
    /// Seeds the default area ranges (200–600, 600–900, over 900 m²) for the eight built-in project types.
    /// Idempotent (ON CONFLICT DO NOTHING): the same rows may already exist when they were added by hand
    /// before this migration ran. Values mirror <c>ProjectAreaRange.SeededDefaults</c> (HasData).
    /// </summary>
    public partial class SeedProjectAreaRanges : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                INSERT INTO "ProjectAreaRanges"
                    ("Id", "ProjectTypeId", "MinSqm", "MaxSqm", "SortOrder", "IsActive", "Status", "CreatedBy", "CreatedDate", "UpdatedBy", "UpdatedDate")
                SELECT ('a2000001-0000-4000-8000-' || lpad(t.n::text, 10, '0') || lpad(r.n::text, 2, '0'))::uuid,
                       ('a1000001-0000-4000-8000-' || lpad(t.n::text, 12, '0'))::uuid,
                       r.min_sqm, r.max_sqm, r.sort_order, TRUE, 1,
                       '00000000-0000-0000-0000-000000000001'::uuid, TIMESTAMPTZ '2026-12-18 00:00:00+00', NULL, NULL
                FROM generate_series(1, 8) AS t(n)
                CROSS JOIN (VALUES (1, 200.00, 600.00, 10), (2, 600.00, 900.00, 20), (3, 900.00, 100000.00, 30))
                    AS r(n, min_sqm, max_sqm, sort_order)
                WHERE EXISTS (SELECT 1 FROM "ProjectTypes" pt WHERE pt."Id" = ('a1000001-0000-4000-8000-' || lpad(t.n::text, 12, '0'))::uuid)
                ON CONFLICT ("Id") DO NOTHING;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Projects.ProjectAreaRangeId is ON DELETE SET NULL, so projects keep their AreaSqm.
            migrationBuilder.Sql("""
                DELETE FROM "ProjectAreaRanges" WHERE "Id"::text LIKE 'a2000001-0000-4000-8000-%';
                """);
        }
    }
}
