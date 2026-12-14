namespace Store.Domain.Catalog;

public class Product
{
    public int Id { get; set; }

    /// <summary>URL-friendly name, e.g. "cloud-plaid-pajama-set". Unique.</summary>
    public string Slug { get; set; } = "";

    public string NameEn { get; set; } = "";
    public string NameAr { get; set; } = "";
    public string DescriptionEn { get; set; } = "";
    public string DescriptionAr { get; set; } = "";

    /// <summary>Regular price in the store currency.</summary>
    public decimal Price { get; set; }

    /// <summary>When set (and lower than <see cref="Price"/>), the product is on sale.</summary>
    public decimal? SalePrice { get; set; }

    /// <summary>Optional end of the sale. After this moment the regular price applies again.</summary>
    public DateTime? SaleEndsAtUtc { get; set; }

    public int CategoryId { get; set; }
    public Category? Category { get; set; }

    /// <summary>Hidden products are not shown in the store but stay in old orders.</summary>
    public bool IsActive { get; set; } = true;

    /// <summary>Featured products appear on the home page.</summary>
    public bool IsFeatured { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public List<ProductImage> Images { get; set; } = [];
    public List<ProductVariant> Variants { get; set; } = [];

    public bool IsOnSale(DateTime nowUtc) =>
        SalePrice is { } sale && sale < Price && (SaleEndsAtUtc is null || SaleEndsAtUtc > nowUtc);

    /// <summary>The price a customer pays right now.</summary>
    public decimal CurrentPrice(DateTime nowUtc) => IsOnSale(nowUtc) ? SalePrice!.Value : Price;
}
