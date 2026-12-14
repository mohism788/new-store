namespace Store.Domain.Catalog;

/// <summary>A group of products shown in the store menu, e.g. "Kids pajamas".</summary>
public class Category
{
    public int Id { get; set; }

    /// <summary>URL-friendly name, e.g. "kids-pajamas". Unique.</summary>
    public string Slug { get; set; } = "";

    public string NameEn { get; set; } = "";
    public string NameAr { get; set; } = "";
    public string? DescriptionEn { get; set; }
    public string? DescriptionAr { get; set; }

    /// <summary>Optional cover image shown on the home page category tiles.</summary>
    public string? ImageUrl { get; set; }

    /// <summary>Lower numbers appear first in menus.</summary>
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;

    public List<Product> Products { get; set; } = [];
}
