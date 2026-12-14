using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Store.Application.Admin;
using Store.Application.Common;
using Store.Domain.Orders;
using Store.Domain.Users;

namespace Store.Api.Controllers.Admin;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = Roles.Any)]
public class AdminOrdersController(AdminOrderService orders, SettingsService settings) : ControllerBase
{
    [HttpGet("dashboard")]
    public Task<DashboardDto> Dashboard(CancellationToken ct) => orders.GetDashboardAsync(ct);

    [HttpGet("orders")]
    public Task<Paged<AdminOrderRowDto>> List([FromQuery] OrderStatus? status, [FromQuery] string? q, [FromQuery] int page = 1, [FromQuery] int pageSize = 30, CancellationToken ct = default) =>
        orders.GetOrdersAsync(status, q, page, Math.Clamp(pageSize, 1, 100), ct);

    [HttpGet("orders/{id:int}")]
    public Task<AdminOrderDto> Get(int id, CancellationToken ct) => orders.GetOrderAsync(id, ct);

    [HttpPut("orders/{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(int id, UpdateOrderStatusRequest req, CancellationToken ct)
    {
        await orders.UpdateStatusAsync(id, req.Status, ct);
        return NoContent();
    }

    [HttpGet("settings")]
    public Task<SettingsDto> GetSettings(CancellationToken ct) => settings.GetAsync(ct);

    [HttpPut("settings")]
    public async Task<IActionResult> SaveSettings(SettingsDto dto, CancellationToken ct)
    {
        await settings.SaveAsync(dto, ct);
        return NoContent();
    }
}
