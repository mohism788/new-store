using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Store.Application.Admin;
using Store.Application.Common;
using Store.Domain.Orders;
using Store.Domain.Users;
using Store.Infrastructure.Identity;

namespace Store.Api.Controllers.Admin;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = Roles.Any)]
public class AdminOrdersController(AdminOrderService orders, SettingsService settings, UserManager<AdminUser> users) : ControllerBase
{
    [HttpGet("dashboard")]
    public Task<DashboardDto> Dashboard(CancellationToken ct) => orders.GetDashboardAsync(ct);

    [HttpGet("orders")]
    public Task<Paged<AdminOrderRowDto>> List([FromQuery] OrderStatus? status, [FromQuery] string? q, [FromQuery] int page = 1, [FromQuery] int pageSize = 30, CancellationToken ct = default) =>
        orders.GetOrdersAsync(status, q, page, Math.Clamp(pageSize, 1, 100), ct);

    [HttpGet("orders/{id:int}")]
    public Task<AdminOrderDto> Get(int id, CancellationToken ct) => orders.GetOrderAsync(id, ct);

    /// <summary>Changes an order's status. The signed-in admin must type their password again first.</summary>
    [HttpPut("orders/{id:int}/status")]
    [EnableRateLimiting("login")] // the password check must not be guessable at speed
    public async Task<IActionResult> UpdateStatus(int id, UpdateOrderStatusRequest req, CancellationToken ct)
    {
        var user = await users.GetUserAsync(User);
        if (user is null || string.IsNullOrEmpty(req.Password) || !await users.CheckPasswordAsync(user, req.Password))
            return StatusCode(StatusCodes.Status403Forbidden, new ProblemDetails { Title = "Password is not correct", Status = StatusCodes.Status403Forbidden });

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
