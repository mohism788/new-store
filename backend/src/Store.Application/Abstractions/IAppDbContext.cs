using Microsoft.EntityFrameworkCore;
using Store.Domain.Catalog;
using Store.Domain.Orders;
using Store.Domain.Settings;

namespace Store.Application.Abstractions;

/// <summary>The database as seen by the application services. Implemented in Store.Infrastructure.</summary>
public interface IAppDbContext
{
    DbSet<Category> Categories { get; }
    DbSet<Product> Products { get; }
    DbSet<ProductImage> ProductImages { get; }
    DbSet<ProductVariant> ProductVariants { get; }
    DbSet<Order> Orders { get; }
    DbSet<OrderItem> OrderItems { get; }
    DbSet<StoreSettings> StoreSettings { get; }

    Task<int> SaveChangesAsync(CancellationToken ct = default);
}
