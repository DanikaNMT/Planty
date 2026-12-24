using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Planty.Infrastructure.Data.Migrations
{
    /// <summary>
    /// Only adds an empty column and its index; existing rows are not touched.
    /// </summary>
    [DbContext(typeof(PlantDbContext))]
    [Migration("20261224090000_AddGoogleLogin")]
    public partial class AddGoogleLogin : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "GoogleId",
                table: "Users",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Users_GoogleId",
                table: "Users",
                column: "GoogleId",
                unique: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(name: "IX_Users_GoogleId", table: "Users");
            migrationBuilder.DropColumn(name: "GoogleId", table: "Users");
        }
    }
}
