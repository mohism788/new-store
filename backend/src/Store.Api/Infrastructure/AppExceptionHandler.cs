using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Store.Application.Common;

namespace Store.Api.Infrastructure;

/// <summary>Turns <see cref="AppException"/> into a clean JSON error with a readable message.</summary>
public class AppExceptionHandler(IProblemDetailsService problems) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext http, Exception exception, CancellationToken ct)
    {
        if (exception is not AppException app) return false;
        http.Response.StatusCode = app.StatusCode;
        // A field error uses the same shape as ASP.NET's own validation errors ("errors": { field: [message] }),
        // so the page can show it under the right input.
        var details = app.Field is null
            ? new ProblemDetails { Status = app.StatusCode, Title = app.Message }
            : new ValidationProblemDetails(new Dictionary<string, string[]> { [app.Field] = [app.Message] }) { Status = app.StatusCode, Title = app.Message };
        if (app.Code is not null)
        {
            details.Extensions["code"] = app.Code;
            foreach (var (key, value) in app.Values) details.Extensions[key] = value;
        }
        return await problems.TryWriteAsync(new ProblemDetailsContext { HttpContext = http, ProblemDetails = details });
    }
}
