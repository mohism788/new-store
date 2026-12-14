using Microsoft.EntityFrameworkCore;
using Store.Application.Abstractions;
using Store.Application.Common;
using Store.Domain.Catalog;

namespace Store.Application.Catalog;

/// <summary>Read-only queries for the public store: categories, product lists and product pages.</summary>
public class CatalogService(IAppDbContext db, TimeProvider clock)
{
    /// <summary>Products added in the last 14 days get a "New" label.</summary>
    private static readonly TimeSpan NewFor = TimeSpan.FromDays(14);

    private static readonly string[] SizeOrder =
        ["0-6M", "6-12M", "1-2Y", "2-3Y", "3-4Y", "4-5Y", "5-6Y", "6-7Y", "7-8Y", "8-10Y", "10-12Y",
         "XS", "S", "M", "L", "XL", "XXL", "3XL", "One size"];

    public async Task<StoreInfoDto> GetStoreInfoAsync(CancellationToken ct)
    {
        var s = await db.StoreSettings.AsNoTracking().FirstAsync(ct);
        return new StoreInfoDto(s.Currency, s.ShippingFee, s.FreeShippingThreshold);
    }

    public async Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(string? lang, CancellationToken ct)
    {
        var rows = await db.Categories.AsNoTracking()
            .Where(c => c.IsActive)
            .OrderBy(c => c.SortOrder).ThenBy(c => c.NameEn)
            .Select(c => new { c, Count = c.Products.Count(p => p.IsActive) })
            .ToListAsync(ct);

        return rows.Select(r => new CategoryDto(
            r.c.Id, r.c.Slug,
            Lang.Pick(lang, r.c.NameEn, r.c.NameAr),
            Lang.Pick(lang, r.c.DescriptionEn ?? "", r.c.DescriptionAr ?? "") is { Length: > 0 } d ? d : null,
            r.c.ImageUrl, r.Count)).ToList();
    }

    public async Task<ProductListDto> GetProductsAsync(ProductQuery q, CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var query = ActiveProducts();

        if (!string.IsNullOrWhiteSpace(q.Category))
            query = query.Where(p => p.Category!.Slug == q.Category);
        if (q.Featured == true)
            query = query.Where(p => p.IsFeatured);
        if (q.Sale == true)
            query = query.Where(p => p.SalePrice != null && p.SalePrice < p.Price && (p.SaleEndsAtUtc == null || p.SaleEndsAtUtc > now));
        if (!string.IsNullOrWhiteSpace(q.Q))
        {
            var term = q.Q.Trim();
            query = query.Where(p => p.NameEn.Contains(term) || p.NameAr.Contains(term) || p.Category!.NameEn.Contains(term) || p.Category.NameAr.Contains(term));
        }

        // Facets are computed before size/color/price filters so the panel keeps showing all options.
        var facets = await BuildFacetsAsync(query, q.Lang, now, ct);

        if (q.Sizes is { Length: > 0 })
            query = query.Where(p => p.Variants.Any(v => q.Sizes.Contains(v.Size) && v.Stock > 0));
        if (q.Colors is { Length: > 0 })
            query = query.Where(p => p.Variants.Any(v => q.Colors.Contains(v.ColorHex)));
        if (q.InStock == true)
            query = query.Where(p => p.Variants.Any(v => v.Stock > 0));

        // "Current price" in SQL: the sale price while a sale is running, otherwise the regular price.
        var priced = query.Select(p => new
        {
            P = p,
            Current = p.SalePrice != null && p.SalePrice < p.Price && (p.SaleEndsAtUtc == null || p.SaleEndsAtUtc > now) ? p.SalePrice.Value : p.Price,
        });
        if (q.MinPrice is { } min) priced = priced.Where(x => x.Current >= min);
        if (q.MaxPrice is { } max) priced = priced.Where(x => x.Current <= max);

        priced = q.Sort switch
        {
            "price-asc" => priced.OrderBy(x => x.Current).ThenBy(x => x.P.Id),
            "price-desc" => priced.OrderByDescending(x => x.Current).ThenBy(x => x.P.Id),
            "name" => priced.OrderBy(x => x.P.NameEn),
            _ => priced.OrderByDescending(x => x.P.CreatedAtUtc).ThenByDescending(x => x.P.Id),
        };

        var pageSize = Math.Clamp(q.PageSize, 1, 60);
        var page = Math.Max(1, q.Page);
        var total = await priced.CountAsync(ct);
        var items = await priced.Skip((page - 1) * pageSize).Take(pageSize).Select(x => x.P).ToListAsync(ct);

        return new ProductListDto(items.Select(p => ToCard(p, q.Lang, now)).ToList(), total, page, pageSize, facets);
    }

    public async Task<ProductDetailDto> GetProductAsync(string slug, string? lang, CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var p = await ActiveProducts().FirstOrDefaultAsync(x => x.Slug == slug, ct)
                ?? throw AppException.NotFound("Product");

        var related = await ActiveProducts()
            .Where(x => x.CategoryId == p.CategoryId && x.Id != p.Id)
            .OrderByDescending(x => x.IsFeatured).ThenByDescending(x => x.CreatedAtUtc)
            .Take(4).ToListAsync(ct);

        return new ProductDetailDto(
            p.Id, p.Slug,
            Lang.Pick(lang, p.NameEn, p.NameAr),
            Lang.Pick(lang, p.DescriptionEn, p.DescriptionAr),
            p.Category!.Slug, Lang.Pick(lang, p.Category.NameEn, p.Category.NameAr),
            p.Price, p.IsOnSale(now) ? p.SalePrice : null, p.IsOnSale(now) ? p.SaleEndsAtUtc : null,
            p.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).ToList(),
            SortVariants(p.Variants).Select(v => ToVariant(v, lang)).ToList(),
            related.Select(r => ToCard(r, lang, now)).ToList());
    }

    private IQueryable<Product> ActiveProducts() =>
        db.Products.AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Images)
            .Include(p => p.Variants)
            .Where(p => p.IsActive && p.Category!.IsActive);

    private static async Task<ProductFacets> BuildFacetsAsync(IQueryable<Product> query, string? lang, DateTime now, CancellationToken ct)
    {
        var variants = await query.SelectMany(p => p.Variants)
            .Select(v => new { v.Size, v.ColorHex, v.ColorNameEn, v.ColorNameAr })
            .Distinct().ToListAsync(ct);

        var prices = await query.Select(p =>
            p.SalePrice != null && p.SalePrice < p.Price && (p.SaleEndsAtUtc == null || p.SaleEndsAtUtc > now) ? p.SalePrice.Value : p.Price)
            .ToListAsync(ct);

        var sizes = variants.Select(v => v.Size).Distinct().OrderBy(SizeRank).ThenBy(s => s).ToList();
        var colors = variants.GroupBy(v => v.ColorHex)
            .Select(g => new ColorDto(Lang.Pick(lang, g.First().ColorNameEn, g.First().ColorNameAr), g.Key))
            .OrderBy(c => c.Name).ToList();

        return new ProductFacets(sizes, colors, prices.Count > 0 ? prices.Min() : 0, prices.Count > 0 ? prices.Max() : 0);
    }

    private static int SizeRank(string size)
    {
        var i = Array.IndexOf(SizeOrder, size);
        return i < 0 ? int.MaxValue : i;
    }

    private static IEnumerable<ProductVariant> SortVariants(IEnumerable<ProductVariant> v) =>
        v.OrderBy(x => x.ColorNameEn).ThenBy(x => SizeRank(x.Size));

    private static VariantDto ToVariant(ProductVariant v, string? lang) =>
        new(v.Id, v.Size, Lang.Pick(lang, v.ColorNameEn, v.ColorNameAr), v.ColorHex, v.Stock);

    internal ProductCardDto ToCard(Product p, string? lang, DateTime now) => new(
        p.Id, p.Slug,
        Lang.Pick(lang, p.NameEn, p.NameAr),
        p.Category!.Slug, Lang.Pick(lang, p.Category.NameEn, p.Category.NameAr),
        p.Price, p.IsOnSale(now) ? p.SalePrice : null,
        p.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).Take(2).ToList(),
        p.Variants.GroupBy(v => v.ColorHex)
            .Select(g => new ColorDto(Lang.Pick(lang, g.First().ColorNameEn, g.First().ColorNameAr), g.Key)).ToList(),
        SortVariants(p.Variants).Select(v => ToVariant(v, lang)).ToList(),
        p.Variants.Any(v => v.Stock > 0),
        now - p.CreatedAtUtc < NewFor);
}
