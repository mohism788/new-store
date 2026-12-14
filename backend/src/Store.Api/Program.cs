using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Store.Api.Infrastructure;
using Store.Application;
using Store.Infrastructure;
using Store.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

// Secrets for the online server (database password, owner account) live in appsettings.Local.json,
// which git ignores and Visual Studio publishes with the app. Loaded last so it wins over appsettings.json.
// Not used when running in Development on your own computer, so the online database settings in that file
// never replace your local database. See appsettings.Local.example.json and DEPLOY.md.
if (!builder.Environment.IsDevelopment())
    builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true);

// Product photo uploads go to wwwroot/uploads. git doesn't keep that folder and a fresh server won't have it,
// so make sure it exists before the static file server starts.
TryCreateFolder(Path.Combine(builder.Environment.ContentRootPath, "wwwroot", "uploads"), "photo uploads");

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration, builder.Environment);

// Online, requests reach the API through proxies (Vercel's rewrite, then the host's IIS). Without this every
// visitor would look like the proxy's address, so they'd all share one login/order rate limit.
// The proxy addresses are not fixed, so we trust X-Forwarded-For from any sender, up to two hops.
builder.Services.Configure<ForwardedHeadersOptions>(o =>
{
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    o.KnownIPNetworks.Clear();
    o.KnownProxies.Clear();
    o.ForwardLimit = 2;
});

// Keep the keys that protect the sign-in cookie on disk, so admins stay signed in when shared hosting
// restarts or recycles the app.
// If the folder can't be created (no write access), fall back to the default key store instead of failing to start;
// admins then have to sign in again after a restart.
var keysFolder = Path.Combine(builder.Environment.ContentRootPath, "App_Data", "keys");
var dataProtection = builder.Services.AddDataProtection().SetApplicationName("Softly");
if (TryCreateFolder(keysFolder, "sign-in keys"))
    dataProtection.PersistKeysToFileSystem(new DirectoryInfo(keysFolder));

builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<AppExceptionHandler>();
builder.Services.AddOpenApi();

// Admin sign-in uses a secure http-only cookie. The Next.js app proxies /api, so the cookie stays same-site.
builder.Services.AddAuthentication(IdentityConstants.ApplicationScheme).AddIdentityCookies();
builder.Services.ConfigureApplicationCookie(o =>
{
    o.Cookie.Name = "store_admin";
    o.Cookie.HttpOnly = true;
    o.Cookie.SameSite = SameSiteMode.Lax;
    o.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
    o.ExpireTimeSpan = TimeSpan.FromDays(7);
    o.SlidingExpiration = true;
    // An API answers 401/403 instead of redirecting to a login page.
    o.Events.OnRedirectToLogin = ctx => { ctx.Response.StatusCode = 401; return Task.CompletedTask; };
    o.Events.OnRedirectToAccessDenied = ctx => { ctx.Response.StatusCode = 403; return Task.CompletedTask; };
});
builder.Services.AddAuthorization();

// Slow down password guessing and order spam.
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddPolicy("login", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(5) }));
    o.AddPolicy("orders", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(10) }));
});

var app = builder.Build();
app.UseForwardedHeaders(); // first, so everything after sees the visitor's real address

using (var scope = app.Services.CreateScope())
{
    var seeder = scope.ServiceProvider.GetRequiredService<DbSeeder>();
    try
    {
        await seeder.SeedAsync(demoData: app.Configuration.GetValue("Seed:DemoData", app.Environment.IsDevelopment()));
    }
    catch (Exception ex)
    {
        // Say clearly why start-up failed; on the host this ends up in logs\stdout_*.log (see web.config).
        app.Logger.LogCritical(ex, "Start-up failed while preparing the database: {Message}. " +
            "Check ConnectionStrings:Store in appsettings.Local.json (server, database, user and password).", ex.Message);
        throw;
    }
}

app.UseExceptionHandler();
if (app.Environment.IsDevelopment())
    app.MapOpenApi();

app.UseStaticFiles(); // product images: /seed and /uploads
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();

/// <summary>Creates a folder the app needs; on failure writes a warning (shown in the start-up log) and returns false.</summary>
static bool TryCreateFolder(string path, string what)
{
    try
    {
        Directory.CreateDirectory(path);
        return true;
    }
    catch (Exception ex)
    {
        Console.Error.WriteLine($"warning: could not create the {what} folder {path}: {ex.Message}");
        return false;
    }
}
