using System.Text;
using System.Text.RegularExpressions;

namespace Store.Application.Admin;

public static partial class Slugs
{
    /// <summary>"Cloud Plaid Set" → "cloud-plaid-set".</summary>
    public static string From(string text)
    {
        var s = SlugChars().Replace(text.Trim().ToLowerInvariant(), "-").Trim('-');
        return s.Length == 0 ? Guid.NewGuid().ToString("N")[..8] : s;
    }

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex SlugChars();
}
