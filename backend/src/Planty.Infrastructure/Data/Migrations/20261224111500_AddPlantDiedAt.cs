using System;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Planty.Infrastructure.Data.Migrations
{
    /// <summary>Only adds an empty column; existing rows are not touched.</summary>
    [DbContext(typeof(PlantDbContext))]
    [Migration("20261224111500_AddPlantDiedAt")]
    public partial class AddPlantDiedAt : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "DiedAt",
                table: "Plants",
                type: "timestamp with time zone",
                nullable: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "DiedAt", table: "Plants");
        }
    }
}
