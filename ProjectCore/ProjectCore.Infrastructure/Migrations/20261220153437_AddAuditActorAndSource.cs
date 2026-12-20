using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProjectCore.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddAuditActorAndSource : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ActorType",
                table: "AuditLogs",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "User");

            migrationBuilder.AddColumn<string>(
                name: "Source",
                table: "AuditLogs",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            // Until now only logged-in users were audited, except failed logins of unknown accounts.
            migrationBuilder.Sql(
                """UPDATE "AuditLogs" SET "ActorType" = 'Guest' WHERE "Action" = 'LoginFailed' AND "UserId" IS NULL;""");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ActorType",
                table: "AuditLogs");

            migrationBuilder.DropColumn(
                name: "Source",
                table: "AuditLogs");
        }
    }
}
