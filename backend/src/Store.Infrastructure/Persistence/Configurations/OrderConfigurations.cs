using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Store.Domain.Orders;
using Store.Domain.Settings;

namespace Store.Infrastructure.Persistence.Configurations;

public class OrderConfiguration : IEntityTypeConfiguration<Order>
{
    public void Configure(EntityTypeBuilder<Order> b)
    {
        b.HasIndex(x => x.Number).IsUnique();
        b.HasIndex(x => x.Phone);
        b.HasIndex(x => new { x.Status, x.CreatedAtUtc });
        b.Property(x => x.Number).HasMaxLength(40);
        b.Property(x => x.CustomerName).HasMaxLength(100);
        b.Property(x => x.Phone).HasMaxLength(20);
        b.Property(x => x.Email).HasMaxLength(200);
        b.Property(x => x.Governorate).HasMaxLength(60);
        b.Property(x => x.City).HasMaxLength(80);
        b.Property(x => x.AddressLine).HasMaxLength(300);
        b.Property(x => x.Notes).HasMaxLength(500);
        b.Property(x => x.Locale).HasMaxLength(5);
        b.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
        b.Property(x => x.PaymentMethod).HasConversion<string>().HasMaxLength(30);
        b.Property(x => x.PaymentStatus).HasConversion<string>().HasMaxLength(20);
        b.HasMany(x => x.Items).WithOne().HasForeignKey(i => i.OrderId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class OrderItemConfiguration : IEntityTypeConfiguration<OrderItem>
{
    public void Configure(EntityTypeBuilder<OrderItem> b)
    {
        b.Ignore(x => x.LineTotal);
        b.HasIndex(x => x.ProductId);
        b.Property(x => x.ProductNameEn).HasMaxLength(120);
        b.Property(x => x.ProductNameAr).HasMaxLength(120);
        b.Property(x => x.Size).HasMaxLength(20);
        b.Property(x => x.ColorNameEn).HasMaxLength(40);
        b.Property(x => x.ImageUrl).HasMaxLength(400);
    }
}

public class StoreSettingsConfiguration : IEntityTypeConfiguration<StoreSettings>
{
    public void Configure(EntityTypeBuilder<StoreSettings> b)
    {
        b.Property(x => x.Id).ValueGeneratedNever();
        b.Property(x => x.Currency).HasMaxLength(3);
        b.HasData(new StoreSettings { Id = 1, ShippingFee = 70, FreeShippingThreshold = 1500, Currency = "EGP" });
    }
}
