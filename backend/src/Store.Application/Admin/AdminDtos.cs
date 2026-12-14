using System.ComponentModel.DataAnnotations;
using Store.Domain.Orders;

namespace Store.Application.Admin;

// ---------- Categories ----------

public record AdminCategoryDto(int Id, string Slug, string NameEn, string NameAr, string? DescriptionEn, string? DescriptionAr, string? ImageUrl, int SortOrder, bool IsActive, int ProductCount);

public record SaveCategoryRequest
{
    [Required, StringLength(80)] public string NameEn { get; init; } = "";
    [Required, StringLength(80)] public string NameAr { get; init; } = "";
    [StringLength(80), RegularExpression("^[a-z0-9]+(-[a-z0-9]+)*$")] public string? Slug { get; init; }
    [StringLength(400)] public string? DescriptionEn { get; init; }
    [StringLength(400)] public string? DescriptionAr { get; init; }
    public string? ImageUrl { get; init; }
    public int SortOrder { get; init; }
    public bool IsActive { get; init; } = true;
}

// ---------- Products ----------

public record AdminProductRowDto(int Id, string Slug, string NameEn, string CategoryName, decimal Price, decimal? SalePrice, int TotalStock, bool IsActive, bool IsFeatured, string? ImageUrl);

public record AdminImageDto(int Id, string Url, int SortOrder);

public record AdminVariantDto(int? Id, [Required, StringLength(20)] string Size, [Required, StringLength(40)] string ColorNameEn, [Required, StringLength(40)] string ColorNameAr, [Required, RegularExpression("^#[0-9A-Fa-f]{6}$")] string ColorHex, string? Sku, [Range(0, 100000)] int Stock);

public record AdminProductDto(
    int Id, string Slug, string NameEn, string NameAr, string DescriptionEn, string DescriptionAr,
    decimal Price, decimal? SalePrice, DateTime? SaleEndsAtUtc, int CategoryId, bool IsActive, bool IsFeatured,
    IReadOnlyList<AdminImageDto> Images, IReadOnlyList<AdminVariantDto> Variants);

public record SaveProductRequest
{
    [Required, StringLength(120)] public string NameEn { get; init; } = "";
    [Required, StringLength(120)] public string NameAr { get; init; } = "";
    [StringLength(120), RegularExpression("^[a-z0-9]+(-[a-z0-9]+)*$")] public string? Slug { get; init; }
    [StringLength(4000)] public string DescriptionEn { get; init; } = "";
    [StringLength(4000)] public string DescriptionAr { get; init; } = "";
    [Range(0.01, 1_000_000)] public decimal Price { get; init; }
    [Range(0.01, 1_000_000)] public decimal? SalePrice { get; init; }
    public DateTime? SaleEndsAtUtc { get; init; }
    [Range(1, int.MaxValue)] public int CategoryId { get; init; }
    public bool IsActive { get; init; } = true;
    public bool IsFeatured { get; init; }

    /// <summary>The full list of variants. Missing ones are removed, ones without Id are added.</summary>
    public IReadOnlyList<AdminVariantDto> Variants { get; init; } = [];
}

public record ReorderImagesRequest(IReadOnlyList<int> ImageIds);

// ---------- Sales ----------

public record ApplySaleRequest
{
    [Required, MinLength(1)] public IReadOnlyList<int> ProductIds { get; init; } = [];
    [Range(1, 90, ErrorMessage = "Enter a whole number from 1 to 90")] public int PercentOff { get; init; }
    public DateTime? EndsAtUtc { get; init; }
}

public record ClearSaleRequest([Required, MinLength(1)] IReadOnlyList<int> ProductIds);

// ---------- Orders ----------

public record AdminOrderRowDto(int Id, string Number, string CustomerName, string Phone, string Governorate, int ItemCount, decimal Total, OrderStatus Status, DateTime CreatedAtUtc);

public record AdminOrderDto(int Id, string? Email, string? Notes, string Locale, PaymentStatus PaymentStatus, DateTime UpdatedAtUtc, Orders.OrderSummaryDto Summary);

/// <summary>Password is the signed-in admin's own password, asked again before every status change.</summary>
public record UpdateOrderStatusRequest(OrderStatus Status, string Password);

// ---------- Dashboard & settings ----------

public record DashboardDto(
    int NewOrders, int OrdersToday, decimal SalesToday, decimal SalesLast30Days, int OrdersLast30Days,
    IReadOnlyList<DailySales> Last14Days, IReadOnlyList<AdminOrderRowDto> LatestOrders, IReadOnlyList<LowStockDto> LowStock);

public record DailySales(DateOnly Day, int Orders, decimal Sales);

public record LowStockDto(int ProductId, string Name, string Size, string Color, int Stock);

public record SettingsDto([Range(0, 100000)] decimal ShippingFee, [Range(0, 1_000_000)] decimal? FreeShippingThreshold, string Currency);
