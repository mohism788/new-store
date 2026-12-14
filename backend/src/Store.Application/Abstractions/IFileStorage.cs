namespace Store.Application.Abstractions;

/// <summary>
/// Saves uploaded files and returns their public URL.
/// The local implementation writes to wwwroot/uploads; a cloud one (S3, Azure Blob) can replace it later.
/// </summary>
public interface IFileStorage
{
    Task<string> SaveAsync(Stream content, string fileName, string folder, CancellationToken ct = default);
    Task DeleteAsync(string url, CancellationToken ct = default);
}
