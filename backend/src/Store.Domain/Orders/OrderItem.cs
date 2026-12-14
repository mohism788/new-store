namespace Store.Domain.Orders;

/// <summary>
/// A line in an order. Names and prices are copied at the time of purchase,
/// so editing or deleting a product later never changes old orders.
/// </summary>
public class OrderItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }

    public int? ProductId { get; set; }
    public int? VariantId { get; set; }

    public string ProductNameEn { get; set; } = "";
    public string ProductNameAr { get; set; } = "";
    public string Size { get; set; } = "";
    public string ColorNameEn { get; set; } = "";
    public string? ImageUrl { get; set; }

    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }
    public decimal LineTotal => UnitPrice * Quantity;
}
