using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProjectCore.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddEnglishLocalizationFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "TitleEn",
                table: "Videos",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "QuoteEn",
                table: "Testimonials",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "RoleOrCompanyEn",
                table: "Testimonials",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NameEn",
                table: "ProjectTypes",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ContentHtmlEn",
                table: "Projects",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ExcerptEn",
                table: "Projects",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SeoDescriptionEn",
                table: "Projects",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SeoTitleEn",
                table: "Projects",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TitleEn",
                table: "Projects",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "LabelEn",
                table: "ProductSpecs",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ValueEn",
                table: "ProductSpecs",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ContentHtmlEn",
                table: "Products",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NameEn",
                table: "Products",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SeoDescriptionEn",
                table: "Products",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SeoTitleEn",
                table: "Products",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ShortDescriptionEn",
                table: "Products",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DescriptionEn",
                table: "ProductCategories",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NameEn",
                table: "ProductCategories",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ContentHtmlEn",
                table: "Posts",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ExcerptEn",
                table: "Posts",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SeoDescriptionEn",
                table: "Posts",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SeoTitleEn",
                table: "Posts",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TitleEn",
                table: "Posts",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DescriptionEn",
                table: "PostCategories",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NameEn",
                table: "PostCategories",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SeoDescriptionEn",
                table: "DownloadFiles",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SeoTitleEn",
                table: "DownloadFiles",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TitleEn",
                table: "DownloadFiles",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DescriptionEn",
                table: "DownloadCategories",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NameEn",
                table: "DownloadCategories",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TitleEn",
                table: "Banners",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.UpdateData(
                table: "ProjectTypes",
                keyColumn: "Id",
                keyValue: new Guid("a1000001-0000-4000-8000-000000000001"),
                column: "NameEn",
                value: null);

            migrationBuilder.UpdateData(
                table: "ProjectTypes",
                keyColumn: "Id",
                keyValue: new Guid("a1000001-0000-4000-8000-000000000002"),
                column: "NameEn",
                value: null);

            migrationBuilder.UpdateData(
                table: "ProjectTypes",
                keyColumn: "Id",
                keyValue: new Guid("a1000001-0000-4000-8000-000000000003"),
                column: "NameEn",
                value: null);

            migrationBuilder.UpdateData(
                table: "ProjectTypes",
                keyColumn: "Id",
                keyValue: new Guid("a1000001-0000-4000-8000-000000000004"),
                column: "NameEn",
                value: null);

            migrationBuilder.UpdateData(
                table: "ProjectTypes",
                keyColumn: "Id",
                keyValue: new Guid("a1000001-0000-4000-8000-000000000005"),
                column: "NameEn",
                value: null);

            migrationBuilder.UpdateData(
                table: "ProjectTypes",
                keyColumn: "Id",
                keyValue: new Guid("a1000001-0000-4000-8000-000000000006"),
                column: "NameEn",
                value: null);

            migrationBuilder.UpdateData(
                table: "ProjectTypes",
                keyColumn: "Id",
                keyValue: new Guid("a1000001-0000-4000-8000-000000000007"),
                column: "NameEn",
                value: null);

            migrationBuilder.UpdateData(
                table: "ProjectTypes",
                keyColumn: "Id",
                keyValue: new Guid("a1000001-0000-4000-8000-000000000008"),
                column: "NameEn",
                value: null);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TitleEn",
                table: "Videos");

            migrationBuilder.DropColumn(
                name: "QuoteEn",
                table: "Testimonials");

            migrationBuilder.DropColumn(
                name: "RoleOrCompanyEn",
                table: "Testimonials");

            migrationBuilder.DropColumn(
                name: "NameEn",
                table: "ProjectTypes");

            migrationBuilder.DropColumn(
                name: "ContentHtmlEn",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "ExcerptEn",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "SeoDescriptionEn",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "SeoTitleEn",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "TitleEn",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "LabelEn",
                table: "ProductSpecs");

            migrationBuilder.DropColumn(
                name: "ValueEn",
                table: "ProductSpecs");

            migrationBuilder.DropColumn(
                name: "ContentHtmlEn",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "NameEn",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "SeoDescriptionEn",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "SeoTitleEn",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "ShortDescriptionEn",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "DescriptionEn",
                table: "ProductCategories");

            migrationBuilder.DropColumn(
                name: "NameEn",
                table: "ProductCategories");

            migrationBuilder.DropColumn(
                name: "ContentHtmlEn",
                table: "Posts");

            migrationBuilder.DropColumn(
                name: "ExcerptEn",
                table: "Posts");

            migrationBuilder.DropColumn(
                name: "SeoDescriptionEn",
                table: "Posts");

            migrationBuilder.DropColumn(
                name: "SeoTitleEn",
                table: "Posts");

            migrationBuilder.DropColumn(
                name: "TitleEn",
                table: "Posts");

            migrationBuilder.DropColumn(
                name: "DescriptionEn",
                table: "PostCategories");

            migrationBuilder.DropColumn(
                name: "NameEn",
                table: "PostCategories");

            migrationBuilder.DropColumn(
                name: "SeoDescriptionEn",
                table: "DownloadFiles");

            migrationBuilder.DropColumn(
                name: "SeoTitleEn",
                table: "DownloadFiles");

            migrationBuilder.DropColumn(
                name: "TitleEn",
                table: "DownloadFiles");

            migrationBuilder.DropColumn(
                name: "DescriptionEn",
                table: "DownloadCategories");

            migrationBuilder.DropColumn(
                name: "NameEn",
                table: "DownloadCategories");

            migrationBuilder.DropColumn(
                name: "TitleEn",
                table: "Banners");
        }
    }
}
