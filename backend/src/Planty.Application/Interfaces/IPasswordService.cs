namespace Planty.Application.Interfaces;

public interface IPasswordService
{
    string HashPassword(string password);

    /// <summary>Also accepts hashes in the old format, so existing accounts keep working.</summary>
    bool VerifyPassword(string password, string hash);

    /// <summary>True for hashes in the old format; replace them after a successful login.</summary>
    bool NeedsRehash(string hash);
}
