using Microsoft.AspNetCore.Identity;

namespace Store.Infrastructure.Identity;

/// <summary>A business partner who can sign in to the admin panel.</summary>
public class AdminUser : IdentityUser
{
    public string FullName { get; set; } = "";
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}
