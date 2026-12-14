using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Store.Application.Abstractions;
using Store.Infrastructure.Files;
using Store.Infrastructure.Identity;
using Store.Infrastructure.Payments;
using Store.Infrastructure.Persistence;

namespace Store.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config, IHostEnvironment env)
    {
        services.AddDbContext<AppDbContext>(o => o.UseSqlServer(
            config.GetConnectionString("Store"),
            sql => sql.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery)));
        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());

        // Development only (appsettings.Development.json) so the temporary admin/admin login works.
        // Ignored in any other environment, even if the setting is copied into another settings file.
        var devPasswords = env.IsDevelopment() && config.GetValue("Identity:DevPasswords", false);
        services.AddIdentityCore<AdminUser>(o =>
            {
                o.Password.RequiredLength = devPasswords ? 1 : 8;
                o.Password.RequireDigit = !devPasswords;
                o.Password.RequireLowercase = !devPasswords;
                o.Password.RequireNonAlphanumeric = false;
                o.Password.RequireUppercase = false;
                o.User.RequireUniqueEmail = true;
                o.Lockout.MaxFailedAccessAttempts = 5;
                o.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(10);
            })
            .AddRoles<IdentityRole>()
            .AddEntityFrameworkStores<AppDbContext>()
            .AddSignInManager();

        services.AddScoped<IFileStorage, LocalFileStorage>();

        // Payment methods. Register more IPaymentProvider implementations here when you add them.
        services.AddScoped<IPaymentProvider, CashOnDeliveryProvider>();

        services.AddScoped<DbSeeder>();
        return services;
    }
}
