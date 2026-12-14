using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Store.Application.Admin;
using Store.Application.Common;
using Store.Domain.Users;

namespace Store.Api.Controllers.Admin;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = Roles.Any)]
public class AdminCatalogController(AdminCatalogService catalog) : ControllerBase
{
    // ---------- Categories ----------

    [HttpGet("categories")]
    public Task<IReadOnlyList<AdminCategoryDto>> Categories(CancellationToken ct) => catalog.GetCategoriesAsync(ct);

    [HttpPost("categories")]
    public async Task<object> CreateCategory(SaveCategoryRequest req, CancellationToken ct) =>
        new { id = await catalog.SaveCategoryAsync(null, req, ct) };

    [HttpPut("categories/{id:int}")]
    public async Task<object> UpdateCategory(int id, SaveCategoryRequest req, CancellationToken ct) =>
        new { id = await catalog.SaveCategoryAsync(id, req, ct) };

    [HttpDelete("categories/{id:int}")]
    public async Task<IActionResult> DeleteCategory(int id, CancellationToken ct)
    {
        await catalog.DeleteCategoryAsync(id, ct);
        return NoContent();
    }

    // ---------- Products ----------

    [HttpGet("products")]
    public Task<Paged<AdminProductRowDto>> Products([FromQuery] string? q, [FromQuery] int? categoryId, [FromQuery] int page = 1, [FromQuery] int pageSize = 30, CancellationToken ct = default) =>
        catalog.GetProductsAsync(q, categoryId, page, Math.Clamp(pageSize, 1, 100), ct);

    [HttpGet("products/{id:int}")]
    public Task<AdminProductDto> Product(int id, CancellationToken ct) => catalog.GetProductAsync(id, ct);

    [HttpPost("products")]
    public async Task<object> CreateProduct(SaveProductRequest req, CancellationToken ct) =>
        new { id = await catalog.SaveProductAsync(null, req, ct) };

    [HttpPut("products/{id:int}")]
    public async Task<object> UpdateProduct(int id, SaveProductRequest req, CancellationToken ct) =>
        new { id = await catalog.SaveProductAsync(id, req, ct) };

    /// <summary>Deletes the product, or hides it when it already appears in orders.</summary>
    [HttpDelete("products/{id:int}")]
    public async Task<object> DeleteProduct(int id, CancellationToken ct) =>
        new { deleted = await catalog.DeleteProductAsync(id, ct) };

    [HttpPost("products/{id:int}/images")]
    [RequestSizeLimit(40 * 1024 * 1024)]
    public async Task<IReadOnlyList<AdminImageDto>> UploadImages(int id, [FromForm] IFormFileCollection files, CancellationToken ct)
    {
        var saved = new List<AdminImageDto>();
        foreach (var file in files)
        {
            await using var stream = file.OpenReadStream();
            saved.Add(await catalog.AddImageAsync(id, stream, file.FileName, ct));
        }
        return saved;
    }

    [HttpDelete("products/{id:int}/images/{imageId:int}")]
    public async Task<IActionResult> DeleteImage(int id, int imageId, CancellationToken ct)
    {
        await catalog.DeleteImageAsync(id, imageId, ct);
        return NoContent();
    }

    [HttpPut("products/{id:int}/images/order")]
    public async Task<IActionResult> ReorderImages(int id, ReorderImagesRequest req, CancellationToken ct)
    {
        await catalog.ReorderImagesAsync(id, req.ImageIds, ct);
        return NoContent();
    }

    // ---------- Sales ----------

    [HttpPost("sales/apply")]
    public async Task<object> ApplySale(ApplySaleRequest req, CancellationToken ct) =>
        new { updated = await catalog.ApplySaleAsync(req, ct) };

    [HttpPost("sales/clear")]
    public async Task<object> ClearSale(ClearSaleRequest req, CancellationToken ct) =>
        new { updated = await catalog.ClearSaleAsync(req.ProductIds, ct) };
}
