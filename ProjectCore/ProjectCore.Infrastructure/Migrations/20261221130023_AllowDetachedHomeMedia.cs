using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProjectCore.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AllowDetachedHomeMedia : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Videos_Source",
                table: "Videos");

            migrationBuilder.AlterColumn<Guid>(
                name: "LogoMediaId",
                table: "Partners",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.AlterColumn<Guid>(
                name: "MediaId",
                table: "Banners",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Videos_Source",
                table: "Videos",
                sql: "NOT (\"VideoMediaId\" IS NOT NULL AND \"ExternalUrl\" IS NOT NULL)");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Videos_Source",
                table: "Videos");

            migrationBuilder.AlterColumn<Guid>(
                name: "LogoMediaId",
                table: "Partners",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

            migrationBuilder.AlterColumn<Guid>(
                name: "MediaId",
                table: "Banners",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "CK_Videos_Source",
                table: "Videos",
                sql: "(\"VideoMediaId\" IS NOT NULL) <> (\"ExternalUrl\" IS NOT NULL)");
        }
    }
}
