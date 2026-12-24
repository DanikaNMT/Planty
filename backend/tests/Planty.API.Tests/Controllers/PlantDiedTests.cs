using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using FluentAssertions;

namespace Planty.API.Tests.Controllers;

public class PlantDiedTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Fact]
    public async Task DeadPlant_NeedsNothing_UntilItIsMarkedAliveAgain()
    {
        var client = await factory.CreateAuthenticatedClientAsync();
        var species = await Read(await client.PostAsJsonAsync("/api/species", new { Name = "Basil", WateringIntervalDays = 1 }));
        var plant = await Read(await client.PostAsJsonAsync("/api/plants", new { Name = "Basil", SpeciesId = species.GetProperty("id").GetGuid() }));
        var url = $"/api/plants/{plant.GetProperty("id").GetGuid()}";
        (await client.PostAsync(url + "/water", null)).StatusCode.Should().Be(HttpStatusCode.OK);

        var dead = await Read(await client.PutAsJsonAsync(url + "/died", new { DiedAt = DateTimeOffset.UtcNow }));
        dead.GetProperty("diedAt").ValueKind.Should().Be(JsonValueKind.String);
        dead.GetProperty("nextWateringDue").ValueKind.Should().Be(JsonValueKind.Null);
        dead.GetProperty("lastWatered").ValueKind.Should().Be(JsonValueKind.String);
        (await client.GetFromJsonAsync<JsonElement>("/api/plants/todos?hoursAhead=48")).GetArrayLength().Should().Be(0);
        (await client.PostAsync(url + "/water", null)).IsSuccessStatusCode.Should().BeFalse();

        var alive = await Read(await client.DeleteAsync(url + "/died"));
        alive.GetProperty("diedAt").ValueKind.Should().Be(JsonValueKind.Null);
        alive.GetProperty("nextWateringDue").ValueKind.Should().Be(JsonValueKind.String);
    }

    [Fact]
    public async Task DateInTheFuture_IsRefused()
    {
        var client = await factory.CreateAuthenticatedClientAsync();
        var plant = await Read(await client.PostAsJsonAsync("/api/plants", new { Name = "Fern" }));
        var response = await client.PutAsJsonAsync($"/api/plants/{plant.GetProperty("id").GetGuid()}/died", new { DiedAt = DateTimeOffset.UtcNow.AddDays(3) });
        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    private static async Task<JsonElement> Read(HttpResponseMessage response)
    {
        response.IsSuccessStatusCode.Should().BeTrue(await response.Content.ReadAsStringAsync());
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }
}
