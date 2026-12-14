namespace Store.Domain.Orders;

public class Order
{
    public int Id { get; set; }

    /// <summary>Short public number the customer sees, e.g. "SF-10042".</summary>
    public string Number { get; set; } = "";

    public string CustomerName { get; set; } = "";
    public string Phone { get; set; } = "";
    public string? Email { get; set; }

    public string Governorate { get; set; } = "";
    public string City { get; set; } = "";
    public string AddressLine { get; set; } = "";
    public string? Notes { get; set; }

    public decimal Subtotal { get; set; }
    public decimal ShippingFee { get; set; }
    public decimal Total { get; set; }

    public PaymentMethod PaymentMethod { get; set; }
    public PaymentStatus PaymentStatus { get; set; }
    public OrderStatus Status { get; set; }

    /// <summary>Language the customer used, so messages can be sent in the same language later.</summary>
    public string Locale { get; set; } = "en";

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;

    public List<OrderItem> Items { get; set; } = [];
}
