namespace Planty.Infrastructure.Data;

using Planty.Domain.Entities;

public static class NewUser
{
    /// <summary>Adds the user with the "Home" location that every account starts with.</summary>
    public static void AddNewUser(this PlantDbContext context, User user)
    {
        context.Users.Add(user);
        context.Locations.Add(new Location
        {
            Name = "Home",
            Description = "Default home location",
            IsDefault = true,
            UserId = user.Id
        });
    }
}
