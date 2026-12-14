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
        return await problems.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = http,
            ProblemDetails = new ProblemDetails { Status = app.StatusCode, Title = app.Message },
        });
    }
}
