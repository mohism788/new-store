namespace Store.Application.Catalog;

public record CategoryDto(int Id, string Slug, string Name, string? Description, string? ImageUrl, int ProductCount);

public record ColorDto(string Name, string Hex);

/// <summary>What a product card needs: two images (main + hover), prices and the sizes in stock.</summary>
public record ProductCardDto(
    int Id,
    string Slug,
    string Name,
    string CategorySlug,
    string CategoryName,
    decimal Price,
    decimal? SalePrice,
    IReadOnlyList<string> Images,
    IReadOnlyList<ColorDto> Colors,
    IReadOnlyList<VariantDto> Variants,
    bool InStock,
    bool IsNew);

public record VariantDto(int Id, string Size, string ColorName, string ColorHex, int Stock);

public record ProductDetailDto(
    int Id,
    string Slug,
    string Name,
    string Description,
    string CategorySlug,
    string CategoryName,
    decimal Price,
    decimal? SalePrice,
    DateTime? SaleEndsAtUtc,
    IReadOnlyList<string> Images,
    IReadOnlyList<VariantDto> Variants,
    IReadOnlyList<ProductCardDto> Related);

public record ProductQuery
{
    public string? Lang { get; init; }
    public string? Category { get; init; }
    public string? Q { get; init; }
    public bool? Sale { get; init; }
    public bool? Featured { get; init; }
    public string[]? Sizes { get; init; }
    public string[]? Colors { get; init; }
    public decimal? MinPrice { get; init; }
    public decimal? MaxPrice { get; init; }
    public bool? InStock { get; init; }

    /// <summary>"new" (default), "price-asc", "price-desc", "name".</summary>
    public string? Sort { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 24;
}

/// <summary>The filter options available for the current listing, used to draw the filter panel.</summary>
public record ProductFacets(IReadOnlyList<string> Sizes, IReadOnlyList<ColorDto> Colors, decimal MinPrice, decimal MaxPrice);

public record ProductListDto(IReadOnlyList<ProductCardDto> Items, int Total, int Page, int PageSize, ProductFacets Facets);

public record StoreInfoDto(string Currency, decimal ShippingFee, decimal? FreeShippingThreshold);
