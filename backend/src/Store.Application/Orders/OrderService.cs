using Microsoft.EntityFrameworkCore;
using Store.Application.Abstractions;
using Store.Application.Common;
using Store.Domain.Orders;

namespace Store.Application.Orders;

/// <summary>Cart pricing and order placement. Prices always come from the database, never from the browser.</summary>
public class OrderService(IAppDbContext db, IEnumerable<IPaymentProvider> paymentProviders, TimeProvider clock)
{
    public async Task<CartQuote> QuoteAsync(CartQuoteRequest req, CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var ids = req.Items.Select(i => i.VariantId).Distinct().ToList();

        var variants = await db.ProductVariants.AsNoTracking()
            .Include(v => v.Product!).ThenInclude(p => p.Images)
            .Where(v => ids.Contains(v.Id) && v.Product!.IsActive)
            .ToDictionaryAsync(v => v.Id, ct);

        var lines = new List<QuoteLine>();
        foreach (var item in MergeLines(req.Items))
        {
            if (!variants.TryGetValue(item.VariantId, out var v)) continue; // removed from the store
            var p = v.Product!;
            var price = p.CurrentPrice(now);
            lines.Add(new QuoteLine(
                v.Id, p.Id, p.Slug,
                Lang.Pick(req.Lang, p.NameEn, p.NameAr),
                v.Size, Lang.Pick(req.Lang, v.ColorNameEn, v.ColorNameAr), v.ColorHex,
                p.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).FirstOrDefault(),
                price, p.IsOnSale(now) ? p.Price : null,
                item.Quantity, v.Stock, price * item.Quantity));
        }

        var settings = await db.StoreSettings.AsNoTracking().FirstAsync(ct);
        var subtotal = lines.Sum(l => l.LineTotal);
        var shipping = lines.Count == 0 ? 0 : settings.ShippingFor(subtotal);
        return new CartQuote(lines, subtotal, shipping, subtotal + shipping, settings.FreeShippingThreshold, settings.Currency);
    }

    public async Task<PlaceOrderResult> PlaceAsync(PlaceOrderRequest req, CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var lines = MergeLines(req.Items).ToList();
        var ids = lines.Select(i => i.VariantId).ToList();

        var variants = await db.ProductVariants
            .Include(v => v.Product!).ThenInclude(p => p.Images)
            .Where(v => ids.Contains(v.Id))
            .ToDictionaryAsync(v => v.Id, ct);

        var order = new Order
        {
            // Temporary value; the real number is built from the database id after the first save.
            Number = Guid.NewGuid().ToString("N"),
            CustomerName = req.CustomerName.Trim(),
            Phone = req.Phone.Replace(" ", ""),
            Email = string.IsNullOrWhiteSpace(req.Email) ? null : req.Email.Trim(),
            Governorate = req.Governorate.Trim(),
            City = req.City.Trim(),
            AddressLine = req.AddressLine.Trim(),
            Notes = string.IsNullOrWhiteSpace(req.Notes) ? null : req.Notes.Trim(),
            PaymentMethod = req.PaymentMethod,
            Status = OrderStatus.New,
            Locale = req.Locale == "ar" ? "ar" : "en",
            CreatedAtUtc = now,
            UpdatedAtUtc = now,
        };

        foreach (var line in lines)
        {
            if (!variants.TryGetValue(line.VariantId, out var v) || !v.Product!.IsActive)
                throw new AppException("One of the items is no longer available. Please review your cart.", 409) { Code = "unavailable" };
            if (v.Stock < line.Quantity)
                throw new AppException($"Only {v.Stock} left of {v.Product.NameEn} ({v.Size}). Please update your cart.", 409)
                {
                    // The storefront shows this in the shopper's language, with the product name in that language.
                    Code = v.Stock <= 0 ? "out_of_stock" : "low_stock",
                    Values = new Dictionary<string, object?>
                    {
                        ["productName"] = Lang.Pick(req.Locale, v.Product.NameEn, v.Product.NameAr),
                        ["size"] = v.Size,
                        ["available"] = v.Stock,
                    },
                };

            v.Stock -= line.Quantity;
            order.Items.Add(new OrderItem
            {
                ProductId = v.ProductId,
                VariantId = v.Id,
                ProductNameEn = v.Product.NameEn,
                ProductNameAr = v.Product.NameAr,
                Size = v.Size,
                ColorNameEn = v.ColorNameEn,
                ImageUrl = v.Product.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).FirstOrDefault(),
                UnitPrice = v.Product.CurrentPrice(now),
                Quantity = line.Quantity,
            });
        }

        var settings = await db.StoreSettings.AsNoTracking().FirstAsync(ct);
        order.Subtotal = order.Items.Sum(i => i.LineTotal);
        order.ShippingFee = settings.ShippingFor(order.Subtotal);
        order.Total = order.Subtotal + order.ShippingFee;

        var provider = paymentProviders.FirstOrDefault(p => p.Method == req.PaymentMethod)
                       ?? throw new AppException("This payment method is not available") { Code = "payment_unavailable" };

        db.Orders.Add(order);
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            // Someone bought the same item at the same moment. Ask the customer to try again with fresh stock.
            throw new AppException("Stock changed while placing your order. Please try again.", 409) { Code = "stock_changed" };
        }

        order.Number = $"SF-{10000 + order.Id}";
        var payment = await provider.StartAsync(order, ct);
        order.PaymentStatus = payment.Status;
        await db.SaveChangesAsync(ct);

        return new PlaceOrderResult(order.Number, order.Total, payment.RedirectUrl);
    }

    /// <summary>Order confirmation page. The phone number is required so order numbers cannot be guessed.</summary>
    public async Task<OrderSummaryDto> GetForCustomerAsync(string number, string phone, string? lang, CancellationToken ct)
    {
        var o = await db.Orders.AsNoTracking().Include(x => x.Items)
                    .FirstOrDefaultAsync(x => x.Number == number && x.Phone == phone.Replace(" ", ""), ct)
                ?? throw AppException.NotFound("Order");
        return ToSummary(o, lang);
    }

    public static OrderSummaryDto ToSummary(Order o, string? lang) => new(
        o.Number, o.Status, o.PaymentMethod, o.CustomerName, o.Phone, o.Governorate, o.City, o.AddressLine,
        o.Subtotal, o.ShippingFee, o.Total, o.CreatedAtUtc,
        o.Items.Select(i => new OrderItemDto(Lang.Pick(lang, i.ProductNameEn, i.ProductNameAr), i.Size, i.ColorNameEn, i.ImageUrl, i.UnitPrice, i.Quantity, i.LineTotal)).ToList());

    private static IEnumerable<CartLineInput> MergeLines(IEnumerable<CartLineInput> items) =>
        items.Where(i => i.Quantity > 0)
             .GroupBy(i => i.VariantId)
             .Select(g => new CartLineInput(g.Key, Math.Min(20, g.Sum(i => i.Quantity))));
}
