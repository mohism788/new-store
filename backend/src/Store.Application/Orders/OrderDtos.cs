using System.ComponentModel.DataAnnotations;
using Store.Domain.Orders;

namespace Store.Application.Orders;

public record CartLineInput(int VariantId, [Range(1, 20)] int Quantity);

public record CartQuoteRequest(IReadOnlyList<CartLineInput> Items, string? Lang);

/// <summary>A cart line checked against the database: current price, stock, and whether it can still be bought.</summary>
public record QuoteLine(
    int VariantId,
    int ProductId,
    string Slug,
    string Name,
    string Size,
    string ColorName,
    string ColorHex,
    string? ImageUrl,
    decimal UnitPrice,
    decimal? OriginalPrice,
    int Quantity,
    int Available,
    decimal LineTotal);

public record CartQuote(IReadOnlyList<QuoteLine> Lines, decimal Subtotal, decimal ShippingFee, decimal Total, decimal? FreeShippingThreshold, string Currency);

public record PlaceOrderRequest
{
    [Required, StringLength(100, MinimumLength = 2)] public string CustomerName { get; init; } = "";
    [Required, RegularExpression(@"^\+?[0-9 ]{8,16}$")] public string Phone { get; init; } = "";
    [EmailAddress, StringLength(200)] public string? Email { get; init; }
    [Required, StringLength(60)] public string Governorate { get; init; } = "";
    [Required, StringLength(80)] public string City { get; init; } = "";
    [Required, StringLength(300, MinimumLength = 5)] public string AddressLine { get; init; } = "";
    [StringLength(500)] public string? Notes { get; init; }
    public PaymentMethod PaymentMethod { get; init; } = PaymentMethod.CashOnDelivery;
    public string Locale { get; init; } = "en";
    [Required, MinLength(1)] public IReadOnlyList<CartLineInput> Items { get; init; } = [];
}

public record PlaceOrderResult(string Number, decimal Total, string? RedirectUrl);

public record OrderItemDto(string Name, string Size, string ColorName, string? ImageUrl, decimal UnitPrice, int Quantity, decimal LineTotal);

public record OrderSummaryDto(
    string Number,
    OrderStatus Status,
    PaymentMethod PaymentMethod,
    string CustomerName,
    string Phone,
    string Governorate,
    string City,
    string AddressLine,
    decimal Subtotal,
    decimal ShippingFee,
    decimal Total,
    DateTime CreatedAtUtc,
    IReadOnlyList<OrderItemDto> Items);
