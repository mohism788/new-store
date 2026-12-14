namespace Store.Application.Common;

public record Paged<T>(IReadOnlyList<T> Items, int Total, int Page, int PageSize)
{
    public int Pages => PageSize == 0 ? 0 : (int)Math.Ceiling(Total / (double)PageSize);
}
