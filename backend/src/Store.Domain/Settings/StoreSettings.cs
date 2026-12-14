namespace Store.Domain.Settings;

/// <summary>Store-wide settings edited from the admin panel. There is always exactly one row (Id = 1).</summary>
public class StoreSettings
{
    public int Id { get; set; } = 1;

    /// <summary>Added to every order at checkout.</summary>
    public decimal ShippingFee { get; set; } = 70;

    /// <summary>When set, orders with a subtotal at or above this amount ship for free.</summary>
    public decimal? FreeShippingThreshold { get; set; } = 1500;

    public string Currency { get; set; } = "EGP";

    public decimal ShippingFor(decimal subtotal) =>
        FreeShippingThreshold is { } t && subtotal >= t ? 0 : ShippingFee;
}
