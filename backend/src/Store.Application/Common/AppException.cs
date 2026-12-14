namespace Store.Application.Common;

/// <summary>An error caused by the request (bad input, missing item). The API turns it into a 400/404 response.</summary>
public class AppException(string message, int statusCode = 400) : Exception(message)
{
    public int StatusCode { get; } = statusCode;

    public static AppException NotFound(string what) => new($"{what} was not found", 404);
}
