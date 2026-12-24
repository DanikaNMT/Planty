namespace Planty.API;

using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;

/// <summary>What Google told us about someone. Only used with a verified email address.</summary>
public record GoogleAccount(string Id, string Email, string Name);

/// <summary>Kept in a cookie between leaving for Google and coming back.</summary>
public record GoogleAttempt(string State, string Nonce, string Verifier, Guid? ConnectUserId);

/// <summary>The conversation with Google: authorization code flow with PKCE.</summary>
public class GoogleLogin
{
    private readonly HttpClient _http;
    private readonly ITimeLimitedDataProtector _protector;
    private readonly ConfigurationManager<OpenIdConnectConfiguration> _discovery;
    private readonly string _clientId;
    private readonly string _clientSecret;

    public GoogleLogin(IConfiguration configuration, IHostEnvironment environment, IDataProtectionProvider protection, HttpClient http)
    {
        _http = http;
        _protector = protection.CreateProtector("google-login").ToTimeLimitedDataProtector();
        _clientId = configuration["GOOGLE_CLIENT_ID"] ?? "";
        _clientSecret = configuration["GOOGLE_CLIENT_SECRET"] ?? "";
        PublicUrl = (configuration["PUBLIC_URL"] ?? "http://localhost:5173").TrimEnd('/');

        // Tests can point this at a stand-in; production always talks to Google
        var authority = environment.IsProduction()
            ? "https://accounts.google.com"
            : configuration["GOOGLE_AUTHORITY"] ?? "https://accounts.google.com";
        _discovery = new ConfigurationManager<OpenIdConnectConfiguration>(
            authority + "/.well-known/openid-configuration",
            new OpenIdConnectConfigurationRetriever(),
            new HttpDocumentRetriever(http) { RequireHttps = environment.IsProduction() });
    }

    public string PublicUrl { get; }

    public bool Enabled => _clientId != "" && _clientSecret != "";

    private string RedirectUri => PublicUrl + "/api/auth/google/callback";

    public async Task<(string Url, GoogleAttempt Attempt)> StartAsync(Guid? connectUserId, CancellationToken cancellationToken)
    {
        var google = await _discovery.GetConfigurationAsync(cancellationToken);
        var attempt = new GoogleAttempt(Random(), Random(), Random(), connectUserId);
        var url = new OpenIdConnectMessage
        {
            IssuerAddress = google.AuthorizationEndpoint,
            ClientId = _clientId,
            RedirectUri = RedirectUri,
            ResponseType = "code",
            Scope = "openid email profile",
            State = attempt.State,
            Nonce = attempt.Nonce,
            Prompt = "select_account"
        };
        url.SetParameter("code_challenge", Base64UrlEncoder.Encode(SHA256.HashData(System.Text.Encoding.ASCII.GetBytes(attempt.Verifier))));
        url.SetParameter("code_challenge_method", "S256");
        return (url.BuildRedirectUrl(), attempt);
    }

    /// <summary>Trades the code for the person's details. Null if anything doesn't add up.</summary>
    public async Task<GoogleAccount?> FinishAsync(string code, GoogleAttempt attempt, CancellationToken cancellationToken)
    {
        var google = await _discovery.GetConfigurationAsync(cancellationToken);
        using var response = await _http.PostAsync(google.TokenEndpoint, new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["grant_type"] = "authorization_code",
            ["code"] = code,
            ["client_id"] = _clientId,
            ["client_secret"] = _clientSecret,
            ["redirect_uri"] = RedirectUri,
            ["code_verifier"] = attempt.Verifier
        }), cancellationToken);
        if (!response.IsSuccessStatusCode) return null;

        var tokens = await response.Content.ReadFromJsonAsync<TokenResponse>(cancellationToken);
        var result = await new JsonWebTokenHandler().ValidateTokenAsync(tokens?.IdToken, new TokenValidationParameters
        {
            ValidIssuer = google.Issuer,
            ValidAudience = _clientId,
            IssuerSigningKeys = google.SigningKeys
        });
        if (!result.IsValid) return null;

        string? Claim(string name) => result.Claims.TryGetValue(name, out var value) ? value?.ToString() : null;

        var id = Claim("sub");
        var email = Claim("email");
        var verified = string.Equals(Claim("email_verified"), "true", StringComparison.OrdinalIgnoreCase);
        if (Claim("nonce") != attempt.Nonce || !verified || string.IsNullOrEmpty(id) || string.IsNullOrEmpty(email))
            return null;

        return new GoogleAccount(id, email, Claim("name") ?? email.Split('@')[0]);
    }

    public string Protect<T>(T value, TimeSpan lifetime) => _protector.Protect(JsonSerializer.Serialize(value), lifetime);

    public T? Unprotect<T>(string? value) where T : class
    {
        if (string.IsNullOrEmpty(value)) return null;
        try { return JsonSerializer.Deserialize<T>(_protector.Unprotect(value)); }
        catch (CryptographicException) { return null; }
    }

    private static string Random() => Base64UrlEncoder.Encode(RandomNumberGenerator.GetBytes(32));

    private record TokenResponse([property: JsonPropertyName("id_token")] string? IdToken);
}
