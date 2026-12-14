using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Store.Infrastructure.Identity;

namespace Store.Api.Controllers;

// Email accepts an email address or a username.
public record LoginRequest([Required] string Email, [Required] string Password, bool Remember = true);
public record MeDto(string Id, string Email, string FullName, IList<string> Roles);

/// <summary>Sign in and out of the admin panel.</summary>
[ApiController]
[Route("api/auth")]
public class AuthController(SignInManager<AdminUser> signIn, UserManager<AdminUser> users) : ControllerBase
{
    [HttpPost("login")]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<MeDto>> Login(LoginRequest req)
    {
        var user = await users.FindByEmailAsync(req.Email) ?? await users.FindByNameAsync(req.Email);
        if (user is null) return Unauthorized(new ProblemDetails { Title = "Email/username or password is not correct" });

        var result = await signIn.PasswordSignInAsync(user, req.Password, req.Remember, lockoutOnFailure: true);
        if (result.IsLockedOut) return Unauthorized(new ProblemDetails { Title = "Too many attempts. Try again in 10 minutes." });
        if (!result.Succeeded) return Unauthorized(new ProblemDetails { Title = "Email/username or password is not correct" });

        return new MeDto(user.Id, user.Email!, user.FullName, await users.GetRolesAsync(user));
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await signIn.SignOutAsync();
        return NoContent();
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<MeDto>> Me()
    {
        var user = await users.GetUserAsync(User);
        if (user is null) return Unauthorized();
        return new MeDto(user.Id, user.Email!, user.FullName, await users.GetRolesAsync(user));
    }
}
