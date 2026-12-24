namespace Planty.API.Controllers;

using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Planty.Application.Interfaces;
using Planty.Domain.Entities;
using Planty.Domain.Repositories;
using Planty.Infrastructure.Data;

/// <summary>
/// Log in with Google. The browser goes to Google and returns to /callback, which remembers who
/// came back in a short-lived encrypted cookie. The login page trades that cookie for a session,
/// so session tokens never appear in a URL.
/// </summary>
[ApiController]
[Route("api/auth/google")]
public class GoogleController(
    GoogleLogin google,
    PlantDbContext dbContext,
    IUserRepository users,
    IPasswordService passwords,
    JwtSettings jwt,
    ILogger<GoogleController> logger) : ControllerBase
{
    private const string AttemptCookie = "planty_google_attempt";
    private const string AccountCookie = "planty_google_account";
    private static readonly TimeSpan CookieLifetime = TimeSpan.FromMinutes(10);

    [HttpGet]
    public IActionResult Status() => Ok(new { enabled = google.Enabled });

    [HttpGet("start")]
    public async Task<IActionResult> Start(CancellationToken cancellationToken)
    {
        if (!google.Enabled) return NotFound();
        var (url, attempt) = await google.StartAsync(null, cancellationToken);
        SetCookie(AttemptCookie, attempt);
        return Redirect(url);
    }

    /// <summary>For someone who is logged in and wants to add Google to their account.</summary>
    [HttpPost("connect")]
    [Authorize]
    public async Task<IActionResult> Connect(CancellationToken cancellationToken)
    {
        if (!google.Enabled) return NotFound();
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var (url, attempt) = await google.StartAsync(userId, cancellationToken);
        SetCookie(AttemptCookie, attempt);
        return Ok(new { url });
    }

    [HttpGet("callback")]
    public async Task<IActionResult> Callback(string? code, string? state, CancellationToken cancellationToken)
    {
        var attempt = google.Unprotect<GoogleAttempt>(Request.Cookies[AttemptCookie]);
        DeleteCookie(AttemptCookie);
        var page = attempt?.ConnectUserId == null ? "/login" : "/settings";

        // No code means the person pressed cancel at Google
        if (string.IsNullOrEmpty(code)) return Redirect($"{google.PublicUrl}{page}?google=cancelled");

        GoogleAccount? account = null;
        if (google.Enabled && attempt != null && state == attempt.State)
        {
            try { account = await google.FinishAsync(code, attempt, cancellationToken); }
            catch (Exception e) when (e is HttpRequestException or InvalidOperationException)
            {
                logger.LogError(e, "Could not finish the login with Google");
            }
        }
        if (account == null) return Redirect($"{google.PublicUrl}{page}?google=failed");

        if (attempt!.ConnectUserId is { } userId)
        {
            var owner = await users.GetByGoogleIdAsync(account.Id, cancellationToken);
            if (owner != null && owner.Id != userId) return Redirect($"{google.PublicUrl}/settings?google=taken");
            var user = await users.GetByIdAsync(userId, cancellationToken);
            if (user == null) return Redirect($"{google.PublicUrl}/settings?google=failed");
            user.GoogleId = account.Id;
            await dbContext.SaveChangesAsync(cancellationToken);
            return Redirect($"{google.PublicUrl}/settings?google=connected");
        }

        SetCookie(AccountCookie, account);
        return Redirect($"{google.PublicUrl}/login?google=finish");
    }

    /// <summary>
    /// Logs in or creates an account. If the address already has an account with a password, that
    /// password is needed once: we never checked that whoever made it owns the address.
    /// </summary>
    [HttpPost("finish")]
    public async Task<IActionResult> Finish([FromBody] FinishGoogleRequest request, CancellationToken cancellationToken)
    {
        var account = google.Unprotect<GoogleAccount>(Request.Cookies[AccountCookie]);
        if (account == null) return BadRequest(new { message = "That took too long. Press Continue with Google again." });

        var user = await users.GetByGoogleIdAsync(account.Id, cancellationToken);
        if (user == null)
        {
            user = await users.GetByEmailAsync(account.Email, cancellationToken);
            if (user != null)
            {
                if (string.IsNullOrEmpty(request.Password))
                    return Ok(new { passwordNeeded = true, email = user.Email });
                if (!passwords.VerifyPassword(request.Password, user.PasswordHash))
                    return Unauthorized(new { message = "That password isn't right." });
                if (passwords.NeedsRehash(user.PasswordHash))
                    user.PasswordHash = passwords.HashPassword(request.Password);
                user.GoogleId = account.Id;
            }
            else
            {
                user = new User
                {
                    UserName = account.Name[..Math.Min(account.Name.Length, 100)],
                    Email = account.Email,
                    GoogleId = account.Id
                };
                dbContext.AddNewUser(user);
            }
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        DeleteCookie(AccountCookie);
        return Ok(new { token = jwt.CreateToken(user) });
    }

    private CookieOptions CookieOptions => new()
    {
        HttpOnly = true,
        // Lax, because the browser has to send it when Google redirects back
        SameSite = SameSiteMode.Lax,
        Secure = google.PublicUrl.StartsWith("https://"),
        Path = "/api/auth/google",
        MaxAge = CookieLifetime
    };

    private void SetCookie<T>(string name, T value) =>
        Response.Cookies.Append(name, google.Protect(value, CookieLifetime), CookieOptions);

    private void DeleteCookie(string name)
    {
        var options = CookieOptions;
        options.MaxAge = null;
        Response.Cookies.Delete(name, options);
    }
}

public record FinishGoogleRequest(string? Password);
