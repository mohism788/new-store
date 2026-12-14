using Microsoft.EntityFrameworkCore;
using Store.Application.Abstractions;

namespace Store.Application.Admin;

public class SettingsService(IAppDbContext db)
{
    public async Task<SettingsDto> GetAsync(CancellationToken ct)
    {
        var s = await db.StoreSettings.AsNoTracking().FirstAsync(ct);
        return new SettingsDto(s.ShippingFee, s.FreeShippingThreshold, s.Currency);
    }

    public async Task SaveAsync(SettingsDto dto, CancellationToken ct)
    {
        var s = await db.StoreSettings.FirstAsync(ct);
        s.ShippingFee = dto.ShippingFee;
        s.FreeShippingThreshold = dto.FreeShippingThreshold is > 0 ? dto.FreeShippingThreshold : null;
        await db.SaveChangesAsync(ct);
    }
}
