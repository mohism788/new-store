using Microsoft.EntityFrameworkCore;
using Store.Application.Abstractions;
using Store.Application.Common;
using Store.Domain.Catalog;

namespace Store.Application.Admin;

/// <summary>Create, edit and remove categories, products, images and sales from the admin panel.</summary>
public class AdminCatalogService(IAppDbContext db, IFileStorage files, TimeProvider clock)
{
    // ---------- Categories ----------

    public async Task<IReadOnlyList<AdminCategoryDto>> GetCategoriesAsync(CancellationToken ct) =>
        await db.Categories.AsNoTracking()
            .OrderBy(c => c.SortOrder).ThenBy(c => c.NameEn)
            .Select(c => new AdminCategoryDto(c.Id, c.Slug, c.NameEn, c.NameAr, c.DescriptionEn, c.DescriptionAr, c.ImageUrl, c.SortOrder, c.IsActive, c.Products.Count))
            .ToListAsync(ct);

    public async Task<int> SaveCategoryAsync(int? id, SaveCategoryRequest req, CancellationToken ct)
    {
        var c = id is null ? new Category() : await db.Categories.FindAsync([id], ct) ?? throw AppException.NotFound("Category");
        var slug = string.IsNullOrWhiteSpace(req.Slug) ? Slugs.From(req.NameEn) : req.Slug;
        if (await db.Categories.AnyAsync(x => x.Slug == slug && x.Id != c.Id, ct))
            throw AppException.ForField(string.IsNullOrWhiteSpace(req.Slug) ? "nameEn" : "slug", $"Another category already uses the link name \"{slug}\"");

        c.Slug = slug;
        c.NameEn = req.NameEn.Trim();
        c.NameAr = req.NameAr.Trim();
        c.DescriptionEn = req.DescriptionEn;
        c.DescriptionAr = req.DescriptionAr;
        c.ImageUrl = req.ImageUrl;
        c.SortOrder = req.SortOrder;
        c.IsActive = req.IsActive;
        if (id is null) db.Categories.Add(c);
        await db.SaveChangesAsync(ct);
        return c.Id;
    }

    public async Task DeleteCategoryAsync(int id, CancellationToken ct)
    {
        var c = await db.Categories.Include(x => x.Products).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw AppException.NotFound("Category");
        if (c.Products.Count > 0)
            throw new AppException("Move or delete the products in this category first, or hide the category instead.");
        db.Categories.Remove(c);
        await db.SaveChangesAsync(ct);
    }

    // ---------- Products ----------

    public async Task<Paged<AdminProductRowDto>> GetProductsAsync(string? q, int? categoryId, int page, int pageSize, CancellationToken ct)
    {
        var query = db.Products.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(q)) query = query.Where(p => p.NameEn.Contains(q) || p.NameAr.Contains(q) || p.Slug.Contains(q));
        if (categoryId is not null) query = query.Where(p => p.CategoryId == categoryId);

        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(p => p.CreatedAtUtc)
            .Skip((Math.Max(1, page) - 1) * pageSize).Take(pageSize)
            .Select(p => new AdminProductRowDto(
                p.Id, p.Slug, p.NameEn, p.Category!.NameEn, p.Price, p.SalePrice,
                p.Variants.Sum(v => v.Stock), p.IsActive, p.IsFeatured,
                p.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).FirstOrDefault()))
            .ToListAsync(ct);
        return new Paged<AdminProductRowDto>(items, total, page, pageSize);
    }

    public async Task<AdminProductDto> GetProductAsync(int id, CancellationToken ct)
    {
        var p = await db.Products.AsNoTracking()
                    .Include(x => x.Images).Include(x => x.Variants)
                    .FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw AppException.NotFound("Product");
        return new AdminProductDto(
            p.Id, p.Slug, p.NameEn, p.NameAr, p.DescriptionEn, p.DescriptionAr, p.Price, p.SalePrice, p.SaleEndsAtUtc,
            p.CategoryId, p.IsActive, p.IsFeatured,
            p.Images.OrderBy(i => i.SortOrder).Select(i => new AdminImageDto(i.Id, i.Url, i.SortOrder)).ToList(),
            p.Variants.OrderBy(v => v.Id).Select(v => new AdminVariantDto(v.Id, v.Size, v.ColorNameEn, v.ColorNameAr, v.ColorHex, v.Sku, v.Stock)).ToList());
    }

    public async Task<int> SaveProductAsync(int? id, SaveProductRequest req, CancellationToken ct)
    {
        if (req.SalePrice is { } sale && sale >= req.Price)
            throw AppException.ForField("salePrice", "The sale price must be lower than the regular price");
        if (!await db.Categories.AnyAsync(c => c.Id == req.CategoryId, ct))
            throw AppException.ForField("categoryId", "Please choose a category");
        if (req.Variants.Count == 0)
            throw AppException.ForField("variants", "Add at least one size");
        var duplicate = req.Variants.Select((v, i) => (v, i))
            .GroupBy(x => (x.v.Size.Trim().ToUpperInvariant(), x.v.ColorHex.ToUpperInvariant()))
            .FirstOrDefault(g => g.Count() > 1);
        if (duplicate is not null)
        {
            var (first, row) = duplicate.Skip(1).First(); // point at the repeated row
            throw AppException.ForField($"variants[{row}].size", $"Size {first.Size} in {first.ColorNameEn} is listed twice");
        }

        var p = id is null
            ? new Product { CreatedAtUtc = clock.GetUtcNow().UtcDateTime }
            : await db.Products.Include(x => x.Variants).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw AppException.NotFound("Product");

        var slug = string.IsNullOrWhiteSpace(req.Slug) ? Slugs.From(req.NameEn) : req.Slug;
        if (await db.Products.AnyAsync(x => x.Slug == slug && x.Id != p.Id, ct))
            throw AppException.ForField(string.IsNullOrWhiteSpace(req.Slug) ? "nameEn" : "slug", $"Another product already uses the link name \"{slug}\"");

        p.Slug = slug;
        p.NameEn = req.NameEn.Trim();
        p.NameAr = req.NameAr.Trim();
        p.DescriptionEn = req.DescriptionEn.Trim();
        p.DescriptionAr = req.DescriptionAr.Trim();
        p.Price = req.Price;
        p.SalePrice = req.SalePrice;
        p.SaleEndsAtUtc = req.SalePrice is null ? null : req.SaleEndsAtUtc;
        p.CategoryId = req.CategoryId;
        p.IsActive = req.IsActive;
        p.IsFeatured = req.IsFeatured;

        // Sync variants: update the ones that still exist, add new ones, remove the rest.
        var keep = req.Variants.Where(v => v.Id is not null).Select(v => v.Id!.Value).ToHashSet();
        foreach (var removed in p.Variants.Where(v => !keep.Contains(v.Id)).ToList())
            p.Variants.Remove(removed);
        foreach (var v in req.Variants)
        {
            var entity = v.Id is null ? null : p.Variants.FirstOrDefault(x => x.Id == v.Id);
            if (entity is null)
            {
                entity = new ProductVariant();
                p.Variants.Add(entity);
            }
            entity.Size = v.Size.Trim();
            entity.ColorNameEn = v.ColorNameEn.Trim();
            entity.ColorNameAr = v.ColorNameAr.Trim();
            entity.ColorHex = v.ColorHex.ToUpperInvariant();
            entity.Sku = string.IsNullOrWhiteSpace(v.Sku) ? null : v.Sku.Trim();
            entity.Stock = v.Stock;
        }

        if (id is null) db.Products.Add(p);
        await db.SaveChangesAsync(ct);
        return p.Id;
    }

    /// <summary>Products that appear in orders are hidden instead of deleted, so order history stays complete.</summary>
    public async Task<bool> DeleteProductAsync(int id, CancellationToken ct)
    {
        var p = await db.Products.Include(x => x.Images).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw AppException.NotFound("Product");
        if (await db.OrderItems.AnyAsync(i => i.ProductId == id, ct))
        {
            p.IsActive = false;
            await db.SaveChangesAsync(ct);
            return false;
        }
        foreach (var img in p.Images) await files.DeleteAsync(img.Url, ct);
        db.Products.Remove(p);
        await db.SaveChangesAsync(ct);
        return true;
    }

    // ---------- Images ----------

    public async Task<AdminImageDto> AddImageAsync(int productId, Stream content, string fileName, CancellationToken ct)
    {
        var p = await db.Products.Include(x => x.Images).FirstOrDefaultAsync(x => x.Id == productId, ct) ?? throw AppException.NotFound("Product");
        var url = await files.SaveAsync(content, fileName, "products", ct);
        var image = new ProductImage { Url = url, SortOrder = p.Images.Count == 0 ? 0 : p.Images.Max(i => i.SortOrder) + 1 };
        p.Images.Add(image);
        await db.SaveChangesAsync(ct);
        return new AdminImageDto(image.Id, image.Url, image.SortOrder);
    }

    public async Task DeleteImageAsync(int productId, int imageId, CancellationToken ct)
    {
        var img = await db.ProductImages.FirstOrDefaultAsync(i => i.Id == imageId && i.ProductId == productId, ct) ?? throw AppException.NotFound("Image");
        db.ProductImages.Remove(img);
        await db.SaveChangesAsync(ct);
        await files.DeleteAsync(img.Url, ct);
    }

    public async Task ReorderImagesAsync(int productId, IReadOnlyList<int> imageIds, CancellationToken ct)
    {
        var images = await db.ProductImages.Where(i => i.ProductId == productId).ToListAsync(ct);
        for (var i = 0; i < imageIds.Count; i++)
        {
            var img = images.FirstOrDefault(x => x.Id == imageIds[i]);
            if (img is not null) img.SortOrder = i;
        }
        await db.SaveChangesAsync(ct);
    }

    // ---------- Sales ----------

    /// <summary>Puts several products on sale at once, e.g. 20% off until the end of the month.</summary>
    public async Task<int> ApplySaleAsync(ApplySaleRequest req, CancellationToken ct)
    {
        var products = await db.Products.Where(p => req.ProductIds.Contains(p.Id)).ToListAsync(ct);
        foreach (var p in products)
        {
            p.SalePrice = Math.Round(p.Price * (100 - req.PercentOff) / 100m, 0, MidpointRounding.AwayFromZero);
            p.SaleEndsAtUtc = req.EndsAtUtc;
        }
        await db.SaveChangesAsync(ct);
        return products.Count;
    }

    public async Task<int> ClearSaleAsync(IReadOnlyList<int> productIds, CancellationToken ct)
    {
        var products = await db.Products.Where(p => productIds.Contains(p.Id)).ToListAsync(ct);
        foreach (var p in products)
        {
            p.SalePrice = null;
            p.SaleEndsAtUtc = null;
        }
        await db.SaveChangesAsync(ct);
        return products.Count;
    }
}
