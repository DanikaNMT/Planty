namespace Planty.API;

using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using Planty.Domain.Entities;

/// <summary>The one place that knows how session tokens are signed.</summary>
public class JwtSettings
{
    // Used to be the fallback in this public repository, so it must never sign real sessions
    private const string PublishedKey = "THIS_IS_A_SUPER_SECRET_KEY_1234567890!!";

    private static readonly TimeSpan Lifetime = TimeSpan.FromDays(7);

    private readonly string _issuer;
    private readonly string _audience;
    private readonly SymmetricSecurityKey _key;

    public JwtSettings(IConfiguration configuration, IHostEnvironment environment)
    {
        var key = configuration["JWT_KEY"] ?? configuration["Jwt:Key"] ?? "";
        if (environment.IsProduction() && (key.Length < 32 || key == PublishedKey))
            throw new InvalidOperationException(
                "Set JWT_KEY to a secret of at least 32 characters, for example from: openssl rand -base64 32");

        _issuer = configuration["JWT_ISSUER"] ?? configuration["Jwt:Issuer"] ?? "Planty";
        _audience = configuration["JWT_AUDIENCE"] ?? configuration["Jwt:Audience"] ?? "PlantyUsers";
        _key = new SymmetricSecurityKey(Encoding.ASCII.GetBytes(key));
    }

    public TokenValidationParameters ValidationParameters => new()
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = _issuer,
        ValidAudience = _audience,
        IssuerSigningKey = _key
    };

    public string CreateToken(User user)
    {
        var token = new JwtSecurityToken(
            issuer: _issuer,
            audience: _audience,
            claims:
            [
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim(JwtRegisteredClaimNames.Email, user.Email),
                new Claim(ClaimTypes.Name, user.UserName)
            ],
            expires: DateTime.UtcNow.Add(Lifetime),
            signingCredentials: new SigningCredentials(_key, SecurityAlgorithms.HmacSha256));
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
