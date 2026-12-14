using Microsoft.EntityFrameworkCore;
using Store.Application.Abstractions;
using Store.Application.Common;
using Store.Application.Orders;
using Store.Domain.Orders;

namespace Store.Application.Admin;

public class AdminOrderService(IAppDbContext db, TimeProvider clock)
{
    /// <summary>Which status an order may move to next. Keeps the flow simple and prevents mistakes.</summary>
    private static readonly Dictionary<OrderStatus, OrderStatus[]> AllowedNext = new()
    {
        [OrderStatus.New] = [OrderStatus.Confirmed, OrderStatus.Cancelled],
        [OrderStatus.Confirmed] = [OrderStatus.Shipped, OrderStatus.Cancelled],
        [OrderStatus.Shipped] = [OrderStatus.Delivered, OrderStatus.Cancelled],
        [OrderStatus.Delivered] = [],
        [OrderStatus.Cancelled] = [],
    };

    /// <summary>One step back from each status: lets the team undo a step marked by mistake.</summary>
    private static readonly Dictionary<OrderStatus, OrderStatus?> PreviousStep = new()
    {
        [OrderStatus.New] = null,
        [OrderStatus.Confirmed] = OrderStatus.New,
        [OrderStatus.Shipped] = OrderStatus.Confirmed,
        [OrderStatus.Delivered] = OrderStatus.Shipped,
        [OrderStatus.Cancelled] = OrderStatus.New, // reopen
    };

    public async Task<Paged<AdminOrderRowDto>> GetOrdersAsync(OrderStatus? status, string? q, int page, int pageSize, CancellationToken ct)
    {
        var query = db.Orders.AsNoTracking();
        if (status is not null) query = query.Where(o => o.Status == status);
        if (!string.IsNullOrWhiteSpace(q)) query = query.Where(o => o.Number.Contains(q) || o.Phone.Contains(q) || o.CustomerName.Contains(q));

        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(o => o.Id)
            .Skip((Math.Max(1, page) - 1) * pageSize).Take(pageSize)
            .Select(ToRow)
            .ToListAsync(ct);
        return new Paged<AdminOrderRowDto>(items, total, page, pageSize);
    }

    public async Task<AdminOrderDto> GetOrderAsync(int id, CancellationToken ct)
    {
        var o = await db.Orders.AsNoTracking().Include(x => x.Items).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw AppException.NotFound("Order");
        return new AdminOrderDto(o.Id, o.Email, o.Notes, o.Locale, o.PaymentStatus, o.UpdatedAtUtc, OrderService.ToSummary(o, "en"));
    }

    public async Task UpdateStatusAsync(int id, OrderStatus next, CancellationToken ct)
    {
        var o = await db.Orders.Include(x => x.Items).FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw AppException.NotFound("Order");
        var isUndo = PreviousStep[o.Status] == next;
        if (!AllowedNext[o.Status].Contains(next) && !isUndo)
            throw new AppException($"An order that is {o.Status} cannot be marked {next}");

        if (isUndo && o.Status == OrderStatus.Cancelled)
        {
            // Cancelling put the items back on the shelf, so reopening takes them out again.
            var variantIds = o.Items.Where(i => i.VariantId != null).Select(i => i.VariantId!.Value).ToList();
            var variants = await db.ProductVariants.Where(v => variantIds.Contains(v.Id)).ToListAsync(ct);
            var lines = o.Items.Select(i => (Item: i, Variant: variants.FirstOrDefault(v => v.Id == i.VariantId))).Where(x => x.Variant != null).ToList();
            var shortLine = lines.FirstOrDefault(x => x.Variant!.Stock < x.Item.Quantity);
            if (shortLine.Item is not null)
                throw new AppException($"Not enough stock to reopen this order: {shortLine.Item.ProductNameEn} size {shortLine.Item.Size}");
            foreach (var (item, v) in lines) v!.Stock -= item.Quantity;
        }
        if (isUndo && o.Status == OrderStatus.Delivered && o.PaymentMethod == PaymentMethod.CashOnDelivery)
            o.PaymentStatus = PaymentStatus.Pending; // it was marked Paid automatically on delivery

        if (next == OrderStatus.Cancelled)
        {
            // Put the items back on the shelf.
            var variantIds = o.Items.Where(i => i.VariantId != null).Select(i => i.VariantId!.Value).ToList();
            var variants = await db.ProductVariants.Where(v => variantIds.Contains(v.Id)).ToListAsync(ct);
            foreach (var item in o.Items)
                if (variants.FirstOrDefault(v => v.Id == item.VariantId) is { } v) v.Stock += item.Quantity;
        }
        if (next == OrderStatus.Delivered && o.PaymentMethod == PaymentMethod.CashOnDelivery)
            o.PaymentStatus = PaymentStatus.Paid; // the courier collected the cash

        o.Status = next;
        o.UpdatedAtUtc = clock.GetUtcNow().UtcDateTime;
        await db.SaveChangesAsync(ct);
    }

    public async Task<DashboardDto> GetDashboardAsync(CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var today = now.Date;
        var from = today.AddDays(-29);

        var recent = await db.Orders.AsNoTracking()
            .Where(o => o.CreatedAtUtc >= from && o.Status != OrderStatus.Cancelled)
            .Select(o => new { o.CreatedAtUtc, o.Total })
            .ToListAsync(ct);

        var last14 = Enumerable.Range(0, 14).Select(i => today.AddDays(i - 13)).Select(day =>
        {
            var dayOrders = recent.Where(o => o.CreatedAtUtc.Date == day).ToList();
            return new DailySales(DateOnly.FromDateTime(day), dayOrders.Count, dayOrders.Sum(o => o.Total));
        }).ToList();

        var latest = await db.Orders.AsNoTracking().OrderByDescending(o => o.Id).Take(6).Select(ToRow).ToListAsync(ct);

        var lowStock = await db.ProductVariants.AsNoTracking()
            .Where(v => v.Stock <= 3 && v.Product!.IsActive)
            .OrderBy(v => v.Stock).Take(8)
            .Select(v => new LowStockDto(v.ProductId, v.Product!.NameEn, v.Size, v.ColorNameEn, v.Stock))
            .ToListAsync(ct);

        return new DashboardDto(
            await db.Orders.CountAsync(o => o.Status == OrderStatus.New, ct),
            recent.Count(o => o.CreatedAtUtc >= today),
            recent.Where(o => o.CreatedAtUtc >= today).Sum(o => o.Total),
            recent.Sum(o => o.Total),
            recent.Count,
            last14, latest, lowStock);
    }

    private static readonly System.Linq.Expressions.Expression<Func<Order, AdminOrderRowDto>> ToRow = o =>
        new AdminOrderRowDto(o.Id, o.Number, o.CustomerName, o.Phone, o.Governorate, o.Items.Sum(i => i.Quantity), o.Total, o.Status, o.CreatedAtUtc);
}
