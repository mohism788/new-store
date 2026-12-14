namespace Store.Domain.Catalog;

/// <summary>One buyable option of a product: a size in a color, with its own stock.</summary>
public class ProductVariant
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }

    /// <summary>e.g. "S", "M", "2-3Y", "One size".</summary>
    public string Size { get; set; } = "";

    public string ColorNameEn { get; set; } = "";
    public string ColorNameAr { get; set; } = "";

    /// <summary>Swatch color shown in the store, e.g. "#C9B8A6".</summary>
    public string ColorHex { get; set; } = "#CCCCCC";

    public string? Sku { get; set; }
    public int Stock { get; set; }

    /// <summary>Used by EF Core to stop two orders from taking the last item at the same time.</summary>
    public byte[] RowVersion { get; set; } = [];
}
