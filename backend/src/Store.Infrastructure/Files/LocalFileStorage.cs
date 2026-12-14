using Microsoft.Extensions.Hosting;
using Store.Application.Abstractions;
using Store.Application.Common;

namespace Store.Infrastructure.Files;

/// <summary>Stores uploads in wwwroot/uploads/{folder}. Good for local development and a single server.</summary>
public class LocalFileStorage(IHostEnvironment env) : IFileStorage
{
    private static readonly HashSet<string> AllowedExtensions = [".jpg", ".jpeg", ".png", ".webp", ".avif"];
    private const long MaxBytes = 8 * 1024 * 1024;

    private string WebRoot => Path.Combine(env.ContentRootPath, "wwwroot");

    public async Task<string> SaveAsync(Stream content, string fileName, string folder, CancellationToken ct = default)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        if (!AllowedExtensions.Contains(ext))
            throw new AppException("Please upload a JPG, PNG, WebP or AVIF image");

        var dir = Path.Combine(WebRoot, "uploads", folder);
        Directory.CreateDirectory(dir);
        var name = $"{Guid.NewGuid():N}{ext}";
        var path = Path.Combine(dir, name);

        await using (var file = File.Create(path))
        {
            await content.CopyToAsync(file, ct);
            if (file.Length > MaxBytes)
            {
                file.Close();
                File.Delete(path);
                throw new AppException("Images must be 8 MB or smaller");
            }
        }
        return $"/uploads/{folder}/{name}";
    }

    public Task DeleteAsync(string url, CancellationToken ct = default)
    {
        // Only files we uploaded are deleted; seed images and external URLs are left alone.
        if (!url.StartsWith("/uploads/", StringComparison.Ordinal)) return Task.CompletedTask;
        var path = Path.GetFullPath(Path.Combine(WebRoot, url.TrimStart('/')));
        if (path.StartsWith(Path.Combine(WebRoot, "uploads"), StringComparison.Ordinal) && File.Exists(path))
            File.Delete(path);
        return Task.CompletedTask;
    }
}
