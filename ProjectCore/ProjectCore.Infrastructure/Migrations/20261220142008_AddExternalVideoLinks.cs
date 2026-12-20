using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProjectCore.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddExternalVideoLinks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<Guid>(
                name: "VideoMediaId",
                table: "Videos",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.AddColumn<string>(
                name: "ExternalUrl",
                table: "Videos",
                type: "character varying(2048)",
                maxLength: 2048,
                nullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "CK_Videos_Source",
                table: "Videos",
                sql: "(\"VideoMediaId\" IS NOT NULL) <> (\"ExternalUrl\" IS NOT NULL)");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // The previous schema can only store uploaded media. Stop before discarding a saved link.
            migrationBuilder.Sql("""
                DO $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM "Videos" WHERE "VideoMediaId" IS NULL) THEN
                        RAISE EXCEPTION 'Convert external videos to uploaded media before rolling back AddExternalVideoLinks';
                    END IF;
                END $$;
                """);

            migrationBuilder.DropCheckConstraint(
                name: "CK_Videos_Source",
                table: "Videos");

            migrationBuilder.DropColumn(
                name: "ExternalUrl",
                table: "Videos");

            migrationBuilder.AlterColumn<Guid>(
                name: "VideoMediaId",
                table: "Videos",
                type: "uuid",
                nullable: false,
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);
        }
    }
}
