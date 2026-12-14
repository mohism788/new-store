using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Store.Domain.Catalog;

namespace Store.Infrastructure.Persistence.Configurations;

public class CategoryConfiguration : IEntityTypeConfiguration<Category>
{
    public void Configure(EntityTypeBuilder<Category> b)
    {
        b.HasIndex(x => x.Slug).IsUnique();
        b.Property(x => x.Slug).HasMaxLength(80);
        b.Property(x => x.NameEn).HasMaxLength(80);
        b.Property(x => x.NameAr).HasMaxLength(80);
        b.Property(x => x.DescriptionEn).HasMaxLength(400);
        b.Property(x => x.DescriptionAr).HasMaxLength(400);
        b.Property(x => x.ImageUrl).HasMaxLength(400);
    }
}

public class ProductConfiguration : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> b)
    {
        b.HasIndex(x => x.Slug).IsUnique();
        b.HasIndex(x => new { x.IsActive, x.CategoryId });
        b.Property(x => x.Slug).HasMaxLength(120);
        b.Property(x => x.NameEn).HasMaxLength(120);
        b.Property(x => x.NameAr).HasMaxLength(120);
        b.Property(x => x.DescriptionEn).HasMaxLength(4000);
        b.Property(x => x.DescriptionAr).HasMaxLength(4000);
        b.HasOne(x => x.Category).WithMany(c => c.Products).HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
        b.HasMany(x => x.Images).WithOne().HasForeignKey(i => i.ProductId).OnDelete(DeleteBehavior.Cascade);
        b.HasMany(x => x.Variants).WithOne(v => v.Product).HasForeignKey(v => v.ProductId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class ProductImageConfiguration : IEntityTypeConfiguration<ProductImage>
{
    public void Configure(EntityTypeBuilder<ProductImage> b) => b.Property(x => x.Url).HasMaxLength(400);
}

public class ProductVariantConfiguration : IEntityTypeConfiguration<ProductVariant>
{
    public void Configure(EntityTypeBuilder<ProductVariant> b)
    {
        b.Property(x => x.Size).HasMaxLength(20);
        b.Property(x => x.ColorNameEn).HasMaxLength(40);
        b.Property(x => x.ColorNameAr).HasMaxLength(40);
        b.Property(x => x.ColorHex).HasMaxLength(7);
        b.Property(x => x.Sku).HasMaxLength(60);
        b.Property(x => x.RowVersion).IsRowVersion();
    }
}
