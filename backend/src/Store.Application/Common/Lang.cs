namespace Store.Application.Common;

/// <summary>Picks the Arabic or English text of a field based on the requested language.</summary>
public static class Lang
{
    public static bool IsArabic(string? lang) => string.Equals(lang, "ar", StringComparison.OrdinalIgnoreCase);

    public static string Pick(string? lang, string en, string ar) =>
        IsArabic(lang) && !string.IsNullOrWhiteSpace(ar) ? ar : en;
}
