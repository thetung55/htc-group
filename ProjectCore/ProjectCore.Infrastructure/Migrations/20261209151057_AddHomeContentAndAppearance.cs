using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProjectCore.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddHomeContentAndAppearance : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Partners",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    LogoMediaId = table.Column<Guid>(type: "uuid", nullable: false),
                    WebsiteUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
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
                    table.PrimaryKey("PK_Partners", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Partners_Media_LogoMediaId",
                        column: x => x.LogoMediaId,
                        principalTable: "Media",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "SiteAppearances",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    LightLogoMediaId = table.Column<Guid>(type: "uuid", nullable: true),
                    DarkLogoMediaId = table.Column<Guid>(type: "uuid", nullable: true),
                    FontFamily = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    LightPrimaryColor = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    LightBackgroundColor = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    LightTextColor = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    DarkPrimaryColor = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    DarkBackgroundColor = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    DarkTextColor = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    CreatedDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: false),
                    UpdatedDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    Status = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SiteAppearances", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SiteAppearances_Media_DarkLogoMediaId",
                        column: x => x.DarkLogoMediaId,
                        principalTable: "Media",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_SiteAppearances_Media_LightLogoMediaId",
                        column: x => x.LightLogoMediaId,
                        principalTable: "Media",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "Testimonials",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    AuthorName = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    RoleOrCompany = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    AvatarMediaId = table.Column<Guid>(type: "uuid", nullable: true),
                    Quote = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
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
                    table.PrimaryKey("PK_Testimonials", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Testimonials_Media_AvatarMediaId",
                        column: x => x.AvatarMediaId,
                        principalTable: "Media",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_Partners_IsActive_SortOrder",
                table: "Partners",
                columns: new[] { "IsActive", "SortOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_Partners_LogoMediaId",
                table: "Partners",
                column: "LogoMediaId");

            migrationBuilder.CreateIndex(
                name: "IX_SiteAppearances_DarkLogoMediaId",
                table: "SiteAppearances",
                column: "DarkLogoMediaId");

            migrationBuilder.CreateIndex(
                name: "IX_SiteAppearances_LightLogoMediaId",
                table: "SiteAppearances",
                column: "LightLogoMediaId");

            migrationBuilder.CreateIndex(
                name: "IX_Testimonials_AvatarMediaId",
                table: "Testimonials",
                column: "AvatarMediaId");

            migrationBuilder.CreateIndex(
                name: "IX_Testimonials_IsActive_SortOrder",
                table: "Testimonials",
                columns: new[] { "IsActive", "SortOrder" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Partners");

            migrationBuilder.DropTable(
                name: "SiteAppearances");

            migrationBuilder.DropTable(
                name: "Testimonials");
        }
    }
}
