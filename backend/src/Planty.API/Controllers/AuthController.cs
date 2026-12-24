using System.Net.Mail;
using Microsoft.AspNetCore.Mvc;
using Planty.Application.Interfaces;
using Planty.Domain.Entities;
using Planty.Domain.Repositories;
using Planty.Infrastructure.Data;

namespace Planty.API.Controllers
{
    [ApiController]
    [Route("api/auth")]
    public class AuthController(
        PlantDbContext dbContext,
        IUserRepository users,
        IPasswordService passwords,
        JwtSettings jwt) : ControllerBase
    {
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request, CancellationToken cancellationToken)
        {
            var name = request.UserName.Trim();
            var email = request.Email.Trim();

            if (name.Length is 0 or > 100)
                return BadRequest(new { message = "Choose a name of at most 100 characters." });
            if (email.Length > 200 || !MailAddress.TryCreate(email, out var parsed) || parsed.Address != email)
                return BadRequest(new { message = "That doesn't look like an email address." });
            if (request.Password.Length < 8)
                return BadRequest(new { message = "Choose a password of at least 8 characters." });
            if (await users.GetByEmailAsync(email, cancellationToken) != null)
                return BadRequest(new { message = "Email already registered. Log in instead." });

            dbContext.AddNewUser(new User
            {
                UserName = name,
                Email = email,
                PasswordHash = passwords.HashPassword(request.Password)
            });
            await dbContext.SaveChangesAsync(cancellationToken);
            return Ok(new { message = "Registration successful." });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
        {
            var user = await users.GetByEmailAsync(request.Email, cancellationToken);
            if (user == null || !passwords.VerifyPassword(request.Password, user.PasswordHash))
                return Unauthorized(new { message = "That email and password don't match." });

            if (passwords.NeedsRehash(user.PasswordHash))
            {
                user.PasswordHash = passwords.HashPassword(request.Password);
                await dbContext.SaveChangesAsync(cancellationToken);
            }

            return Ok(new { token = jwt.CreateToken(user) });
        }
    }

    public class RegisterRequest
    {
        public string UserName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    public class LoginRequest
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }
}
