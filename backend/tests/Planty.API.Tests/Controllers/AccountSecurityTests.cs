using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Planty.Domain.Entities;
using Planty.Infrastructure.Data;

namespace Planty.API.Tests.Controllers;

public class AccountSecurityTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _client;

    public AccountSecurityTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
        WithDb(db => db.Database.EnsureCreated());
    }

    private T WithDb<T>(Func<PlantDbContext, T> work)
    {
        using var scope = _factory.Services.CreateScope();
        return work(scope.ServiceProvider.GetRequiredService<PlantDbContext>());
    }

    private static string OldHash(string password) =>
        Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes(password)));

    [Fact]
    public async Task OldPasswordStillWorks_AndIsReplacedByASaltedHash()
    {
        WithDb(db =>
        {
            db.Users.Add(new User { UserName = "old", Email = "Old@planty.com", PasswordHash = OldHash("short") });
            return db.SaveChanges();
        });

        for (var i = 0; i < 2; i++)
        {
            var response = await _client.PostAsJsonAsync("/api/auth/login", new { Email = "old@planty.com", Password = "short" });
            response.StatusCode.Should().Be(HttpStatusCode.OK);
        }

        WithDb(db => db.Users.Single(u => u.UserName == "old").PasswordHash).Should().StartWith("pbkdf2$");
        var wrong = await _client.PostAsJsonAsync("/api/auth/login", new { Email = "old@planty.com", Password = "Short" });
        wrong.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task AccountWithoutPassword_CannotLogInWithAnEmptyOne()
    {
        WithDb(db =>
        {
            db.Users.Add(new User { UserName = "g", Email = "google@planty.com", GoogleId = "123" });
            return db.SaveChanges();
        });
        var response = await _client.PostAsJsonAsync("/api/auth/login", new { Email = "google@planty.com", Password = "" });
        response.IsSuccessStatusCode.Should().BeFalse();
    }

    [Theory]
    [InlineData("", "a@planty.com", "password123")]
    [InlineData("name", "not-an-email", "password123")]
    [InlineData("name", "b@planty.com", "1234567")]
    public async Task Register_RefusesBadInput(string name, string email, string password)
    {
        var response = await _client.PostAsJsonAsync("/api/auth/register", new { UserName = name, Email = email, Password = password });
        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.Content.ReadAsStringAsync()).Should().Contain("message");
    }

    [Fact]
    public async Task UserSearch_OnlyFindsACompleteEmailAddress()
    {
        var client = await _factory.CreateAuthenticatedClientAsync();
        (await client.GetFromJsonAsync<JsonElement>("/api/user/search?q=planty")).GetArrayLength().Should().Be(0);
        (await client.GetFromJsonAsync<JsonElement>("/api/user/search?q=test@planty.com")).GetArrayLength().Should().Be(1);
    }

    [Fact]
    public async Task InvalidPlant_GivesAMessageInsteadOfAnError500()
    {
        var client = await _factory.CreateAuthenticatedClientAsync();
        var tooLong = await client.PostAsJsonAsync("/api/plants", new { Name = new string('x', 101) });
        tooLong.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        var unknownSpecies = await client.PostAsJsonAsync("/api/plants", new { Name = "Fern", SpeciesId = Guid.NewGuid() });
        unknownSpecies.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Google_IsOffWithoutKeys_AndForgedCookiesAreRefused()
    {
        (await _client.GetStringAsync("/api/auth/google")).Should().Contain("false");
        (await _client.GetAsync("/api/auth/google/start")).StatusCode.Should().Be(HttpStatusCode.NotFound);

        var forged = new HttpRequestMessage(HttpMethod.Post, "/api/auth/google/finish") { Content = JsonContent.Create(new { }) };
        forged.Headers.Add("Cookie", "planty_google_account=forged");
        (await _factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false }).SendAsync(forged))
            .StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }
}
