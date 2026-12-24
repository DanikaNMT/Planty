namespace Planty.Infrastructure.Data;

using Microsoft.EntityFrameworkCore;

public static class DatabaseMigrator
{
    /// <summary>
    /// The migrations are written for PostgreSQL. SQLite is only for trying things out locally:
    /// there the tables are created from the current model. Delete plants.db after a model change.
    /// </summary>
    public static void Migrate(PlantDbContext context)
    {
        if (context.Database.IsNpgsql()) context.Database.Migrate();
        else context.Database.EnsureCreated();
    }
}
