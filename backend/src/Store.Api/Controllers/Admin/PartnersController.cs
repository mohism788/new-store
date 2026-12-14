using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Store.Domain.Users;
using Store.Infrastructure.Identity;

namespace Store.Api.Controllers.Admin;

public record PartnerDto(string Id, string Email, string FullName, string Role, DateTime CreatedAtUtc);
public record CreatePartnerRequest([Required, StringLength(80)] string FullName, [Required, EmailAddress] string Email, [Required, MinLength(8)] string Password, string Role = Roles.Partner);
public record ResetPasswordRequest([Required, MinLength(8)] string Password);

/// <summary>Owners add and remove the partners who can use the admin panel.</summary>
[ApiController]
[Route("api/admin/partners")]
[Authorize(Roles = Roles.Owner)]
public class PartnersController(UserManager<AdminUser> users) : ControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<PartnerDto>> List()
    {
        var all = await users.Users.OrderBy(u => u.CreatedAtUtc).ToListAsync();
        var result = new List<PartnerDto>();
        foreach (var u in all)
        {
            var role = (await users.IsInRoleAsync(u, Roles.Owner)) ? Roles.Owner : Roles.Partner;
            result.Add(new PartnerDto(u.Id, u.Email!, u.FullName, role, u.CreatedAtUtc));
        }
        return result;
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreatePartnerRequest req)
    {
        if (req.Role is not (Roles.Owner or Roles.Partner)) return BadRequest(new ProblemDetails { Title = "Unknown role" });
        var user = new AdminUser { UserName = req.Email, Email = req.Email, FullName = req.FullName.Trim(), EmailConfirmed = true };
        var created = await users.CreateAsync(user, req.Password);
        if (!created.Succeeded) return IdentityProblem(created);
        await users.AddToRoleAsync(user, req.Role);
        return NoContent();
    }

    [HttpPut("{id}/password")]
    public async Task<IActionResult> ResetPassword(string id, ResetPasswordRequest req)
    {
        var user = await users.FindByIdAsync(id);
        if (user is null) return NotFound();
        var token = await users.GeneratePasswordResetTokenAsync(user);
        var result = await users.ResetPasswordAsync(user, token, req.Password);
        if (!result.Succeeded) return IdentityProblem(result);
        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        if (id == users.GetUserId(User)) return BadRequest(new ProblemDetails { Title = "You cannot remove your own account" });
        var user = await users.FindByIdAsync(id);
        if (user is null) return NotFound();
        await users.DeleteAsync(user);
        return NoContent();
    }

    /// <summary>Identity errors as field errors, so the page shows each one under the email or password box.</summary>
    private BadRequestObjectResult IdentityProblem(IdentityResult result)
    {
        var errors = result.Errors
            .GroupBy(e => e.Code.StartsWith("Password") ? "password" : e.Code.Contains("Email") || e.Code.Contains("UserName") ? "email" : "")
            .ToDictionary(g => g.Key, g => g.Select(e => e.Description).ToArray());
        return BadRequest(new ValidationProblemDetails(errors)
        {
            Status = StatusCodes.Status400BadRequest,
            Title = string.Join(" ", result.Errors.Select(e => e.Description)),
        });
    }
}
