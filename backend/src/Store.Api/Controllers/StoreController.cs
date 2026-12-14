using Microsoft.AspNetCore.Mvc;
using Store.Application.Catalog;

namespace Store.Api.Controllers;

/// <summary>Public catalog: what the store shows to customers. Pass ?lang=ar for Arabic text.</summary>
[ApiController]
[Route("api")]
public class StoreController(CatalogService catalog) : ControllerBase
{
    [HttpGet("store/info")]
    public Task<StoreInfoDto> Info(CancellationToken ct) => catalog.GetStoreInfoAsync(ct);

    [HttpGet("categories")]
    public Task<IReadOnlyList<CategoryDto>> Categories([FromQuery] string? lang, CancellationToken ct) =>
        catalog.GetCategoriesAsync(lang, ct);

    [HttpGet("products")]
    public Task<ProductListDto> Products([FromQuery] ProductQuery query, CancellationToken ct) =>
        catalog.GetProductsAsync(query, ct);

    [HttpGet("products/{slug}")]
    public Task<ProductDetailDto> Product(string slug, [FromQuery] string? lang, CancellationToken ct) =>
        catalog.GetProductAsync(slug, lang, ct);
}
