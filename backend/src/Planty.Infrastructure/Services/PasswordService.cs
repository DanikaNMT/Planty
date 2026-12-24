namespace Planty.Infrastructure.Services;

using Planty.Application.Interfaces;
using System.Security.Cryptography;
using System.Text;

/// <summary>
/// Salted PBKDF2, stored as "pbkdf2$iterations$salt$hash". Accounts created before this format
/// have a bare base64 SHA-256 hash. Those still verify and are replaced at the next login.
/// </summary>
public class PasswordService : IPasswordService
{
    private const string Prefix = "pbkdf2";
    private const int Iterations = 210_000;
    private const int SaltSize = 16;
    private const int HashSize = 32;

    public string HashPassword(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(SaltSize);
        var hash = Derive(password, salt, Iterations, HashSize);
        return $"{Prefix}${Iterations}${Convert.ToBase64String(salt)}${Convert.ToBase64String(hash)}";
    }

    public bool VerifyPassword(string password, string hash)
    {
        // Accounts that only use Google have no password
        if (string.IsNullOrEmpty(hash)) return false;

        if (NeedsRehash(hash))
        {
            var legacy = Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes(password)));
            return CryptographicOperations.FixedTimeEquals(
                Encoding.ASCII.GetBytes(legacy), Encoding.ASCII.GetBytes(hash));
        }

        var parts = hash.Split('$');
        if (parts.Length != 4 || !int.TryParse(parts[1], out var iterations)) return false;
        var expected = Convert.FromBase64String(parts[3]);
        var actual = Derive(password, Convert.FromBase64String(parts[2]), iterations, expected.Length);
        return CryptographicOperations.FixedTimeEquals(actual, expected);
    }

    public bool NeedsRehash(string hash) => !hash.StartsWith(Prefix + "$", StringComparison.Ordinal);

    private static byte[] Derive(string password, byte[] salt, int iterations, int size) =>
        Rfc2898DeriveBytes.Pbkdf2(password, salt, iterations, HashAlgorithmName.SHA512, size);
}
