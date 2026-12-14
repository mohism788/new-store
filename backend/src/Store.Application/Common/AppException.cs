namespace Store.Application.Common;

/// <summary>An error caused by the request (bad input, missing item). The API turns it into a 400/404 response.</summary>
/// <param name="field">
/// The request field the problem belongs to, in the JSON spelling the page sends (e.g. "slug", "variants[2].size").
/// When set, the page shows the message right under that field instead of only at the top.
/// </param>
public class AppException(string message, int statusCode = 400, string? field = null) : Exception(message)
{
    public int StatusCode { get; } = statusCode;
    public string? Field { get; } = field;

    /// <summary>
    /// A stable name for the problem (e.g. "low_stock") the storefront turns into a message in the shopper's language.
    /// The English message stays as the fallback.
    /// </summary>
    public string? Code { get; init; }

    /// <summary>Values the translated message needs, e.g. productName, size, available.</summary>
    public IReadOnlyDictionary<string, object?> Values { get; init; } = new Dictionary<string, object?>();

    public static AppException NotFound(string what) => new($"{what} was not found", 404);

    /// <summary>A 400 error that belongs to one field of the form.</summary>
    public static AppException ForField(string field, string message) => new(message, 400, field);
}
