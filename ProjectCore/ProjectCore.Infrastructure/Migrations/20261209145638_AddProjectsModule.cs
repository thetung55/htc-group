using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace ProjectCore.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddProjectsModule : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ProjectTypes",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Slug = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    SortOrder = table.Column<int>(type: "integer", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: false),
                    UpdatedDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    Status = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProjectTypes", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ProjectAreaRanges",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ProjectTypeId = table.Column<Guid>(type: "uuid", nullable: false),
                    MinSqm = table.Column<decimal>(type: "numeric(12,2)", precision: 12, scale: 2, nullable: false),
                    MaxSqm = table.Column<decimal>(type: "numeric(12,2)", precision: 12, scale: 2, nullable: false),
                    SortOrder = table.Column<int>(type: "integer", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: false),
                    UpdatedDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    Status = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProjectAreaRanges", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ProjectAreaRanges_ProjectTypes_ProjectTypeId",
                        column: x => x.ProjectTypeId,
                        principalTable: "ProjectTypes",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "Projects",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Title = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    Kind = table.Column<int>(type: "integer", nullable: false),
                    Excerpt = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    ContentHtml = table.Column<string>(type: "text", nullable: true),
                    CoverMediaId = table.Column<Guid>(type: "uuid", nullable: true),
                    ProjectTypeId = table.Column<Guid>(type: "uuid", nullable: true),
                    AreaSqm = table.Column<decimal>(type: "numeric(12,2)", precision: 12, scale: 2, nullable: true),
                    IsSticky = table.Column<bool>(type: "boolean", nullable: false),
                    ViewCount = table.Column<long>(type: "bigint", nullable: false),
                    AuthorId = table.Column<Guid>(type: "uuid", nullable: true),
                    SourcePostId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: false),
                    UpdatedDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    Status = table.Column<int>(type: "integer", nullable: false),
                    Slug = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    PublishStatus = table.Column<int>(type: "integer", nullable: false),
                    PublishedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    SeoTitle = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: true),
                    SeoDescription = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    LegacyId = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Projects", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Projects_Media_CoverMediaId",
                        column: x => x.CoverMediaId,
                        principalTable: "Media",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_Projects_ProjectTypes_ProjectTypeId",
                        column: x => x.ProjectTypeId,
                        principalTable: "ProjectTypes",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "ProjectLegacyCategoryLinks",
                columns: table => new
                {
                    ProjectId = table.Column<Guid>(type: "uuid", nullable: false),
                    CategoryId = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProjectLegacyCategoryLinks", x => new { x.ProjectId, x.CategoryId });
                    table.ForeignKey(
                        name: "FK_ProjectLegacyCategoryLinks_PostCategories_CategoryId",
                        column: x => x.CategoryId,
                        principalTable: "PostCategories",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_ProjectLegacyCategoryLinks_Projects_ProjectId",
                        column: x => x.ProjectId,
                        principalTable: "Projects",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ProjectLegacySlugs",
                columns: table => new
                {
                    Slug = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    ProjectId = table.Column<Guid>(type: "uuid", nullable: false),
                    SourcePostId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProjectLegacySlugs", x => x.Slug);
                    table.ForeignKey(
                        name: "FK_ProjectLegacySlugs_Projects_ProjectId",
                        column: x => x.ProjectId,
                        principalTable: "Projects",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "ProjectTypes",
                columns: new[] { "Id", "CreatedBy", "CreatedDate", "IsActive", "Name", "Slug", "SortOrder", "Status", "UpdatedBy", "UpdatedDate" },
                values: new object[,]
                {
                    { new Guid("a1000001-0000-4000-8000-000000000001"), new Guid("00000000-0000-0000-0000-000000000001"), new DateTime(2026, 12, 9, 0, 0, 0, 0, DateTimeKind.Utc), true, "Bar", "bar", 10, 1, null, null },
                    { new Guid("a1000001-0000-4000-8000-000000000002"), new Guid("00000000-0000-0000-0000-000000000001"), new DateTime(2026, 12, 9, 0, 0, 0, 0, DateTimeKind.Utc), true, "Karaoke", "karaoke", 20, 1, null, null },
                    { new Guid("a1000001-0000-4000-8000-000000000003"), new Guid("00000000-0000-0000-0000-000000000001"), new DateTime(2026, 12, 9, 0, 0, 0, 0, DateTimeKind.Utc), true, "Pub", "pub", 30, 1, null, null },
                    { new Guid("a1000001-0000-4000-8000-000000000004"), new Guid("00000000-0000-0000-0000-000000000001"), new DateTime(2026, 12, 9, 0, 0, 0, 0, DateTimeKind.Utc), true, "Lounge", "lounge", 40, 1, null, null },
                    { new Guid("a1000001-0000-4000-8000-000000000005"), new Guid("00000000-0000-0000-0000-000000000001"), new DateTime(2026, 12, 9, 0, 0, 0, 0, DateTimeKind.Utc), true, "Bar Beer", "bar-beer", 50, 1, null, null },
                    { new Guid("a1000001-0000-4000-8000-000000000006"), new Guid("00000000-0000-0000-0000-000000000001"), new DateTime(2026, 12, 9, 0, 0, 0, 0, DateTimeKind.Utc), true, "Sky Bar", "sky-bar", 60, 1, null, null },
                    { new Guid("a1000001-0000-4000-8000-000000000007"), new Guid("00000000-0000-0000-0000-000000000001"), new DateTime(2026, 12, 9, 0, 0, 0, 0, DateTimeKind.Utc), true, "Beer Garden", "beer-garden", 70, 1, null, null },
                    { new Guid("a1000001-0000-4000-8000-000000000008"), new Guid("00000000-0000-0000-0000-000000000001"), new DateTime(2026, 12, 9, 0, 0, 0, 0, DateTimeKind.Utc), true, "Hội trường tiệc cưới", "hoi-truong-tiec-cuoi", 80, 1, null, null }
                });

            migrationBuilder.CreateIndex(
                name: "IX_ProjectAreaRanges_ProjectTypeId_IsActive_SortOrder",
                table: "ProjectAreaRanges",
                columns: new[] { "ProjectTypeId", "IsActive", "SortOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_ProjectLegacyCategoryLinks_CategoryId",
                table: "ProjectLegacyCategoryLinks",
                column: "CategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_ProjectLegacySlugs_ProjectId",
                table: "ProjectLegacySlugs",
                column: "ProjectId");

            migrationBuilder.CreateIndex(
                name: "IX_Projects_CoverMediaId",
                table: "Projects",
                column: "CoverMediaId");

            migrationBuilder.CreateIndex(
                name: "IX_Projects_Kind",
                table: "Projects",
                column: "Kind");

            migrationBuilder.CreateIndex(
                name: "IX_Projects_LegacyId",
                table: "Projects",
                column: "LegacyId",
                unique: true,
                filter: "\"LegacyId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Projects_ProjectTypeId",
                table: "Projects",
                column: "ProjectTypeId");

            migrationBuilder.CreateIndex(
                name: "IX_Projects_ProjectTypeId_AreaSqm",
                table: "Projects",
                columns: new[] { "ProjectTypeId", "AreaSqm" });

            migrationBuilder.CreateIndex(
                name: "IX_Projects_PublishStatus_PublishedAt",
                table: "Projects",
                columns: new[] { "PublishStatus", "PublishedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_Projects_Slug",
                table: "Projects",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Projects_SourcePostId",
                table: "Projects",
                column: "SourcePostId",
                unique: true,
                filter: "\"SourcePostId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_ProjectTypes_IsActive_SortOrder",
                table: "ProjectTypes",
                columns: new[] { "IsActive", "SortOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_ProjectTypes_Slug",
                table: "ProjectTypes",
                column: "Slug",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ProjectAreaRanges");

            migrationBuilder.DropTable(
                name: "ProjectLegacyCategoryLinks");

            migrationBuilder.DropTable(
                name: "ProjectLegacySlugs");

            migrationBuilder.DropTable(
                name: "Projects");

            migrationBuilder.DropTable(
                name: "ProjectTypes");
        }
    }
}
