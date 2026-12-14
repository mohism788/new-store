using Microsoft.Extensions.DependencyInjection;
using Store.Application.Admin;
using Store.Application.Catalog;
using Store.Application.Orders;

namespace Store.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddSingleton(TimeProvider.System);
        services.AddScoped<CatalogService>();
        services.AddScoped<OrderService>();
        services.AddScoped<AdminCatalogService>();
        services.AddScoped<AdminOrderService>();
        services.AddScoped<SettingsService>();
        return services;
    }
}
