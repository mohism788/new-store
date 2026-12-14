namespace Store.Domain.Catalog;

public class ProductImage
{
    public int Id { get; set; }
    public int ProductId { get; set; }

    /// <summary>Public URL of the image, e.g. "/uploads/products/abc.jpg".</summary>
    public string Url { get; set; } = "";

    /// <summary>The first image (lowest number) is the main one; the second is shown on hover.</summary>
    public int SortOrder { get; set; }
}
