using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Store.Application.Orders;

namespace Store.Api.Controllers;

[ApiController]
[Route("api")]
public class OrdersController(OrderService orders) : ControllerBase
{
    /// <summary>Checks a cart against current prices and stock, and adds shipping.</summary>
    [HttpPost("cart/quote")]
    public Task<CartQuote> Quote(CartQuoteRequest request, CancellationToken ct) => orders.QuoteAsync(request, ct);

    [HttpPost("orders")]
    [EnableRateLimiting("orders")]
    public Task<PlaceOrderResult> Place(PlaceOrderRequest request, CancellationToken ct) => orders.PlaceAsync(request, ct);

    [HttpGet("orders/{number}")]
    public Task<OrderSummaryDto> Get(string number, [FromQuery] string phone, [FromQuery] string? lang, CancellationToken ct) =>
        orders.GetForCustomerAsync(number, phone, lang, ct);
}
