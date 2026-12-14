using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Store.Domain.Catalog;
using Store.Domain.Orders;
using Store.Domain.Users;
using Store.Infrastructure.Identity;

namespace Store.Infrastructure.Persistence;

/// <summary>
/// Applies migrations, creates the admin roles and the first owner account,
/// and (in development) fills an empty store with demo products and orders.
/// </summary>
public class DbSeeder(AppDbContext db, UserManager<AdminUser> users, RoleManager<IdentityRole> roles, IConfiguration config, IHostEnvironment env, ILogger<DbSeeder> log)
{
    public async Task SeedAsync(bool demoData)
    {
        await db.Database.MigrateAsync();

        foreach (var role in new[] { Roles.Owner, Roles.Partner })
            if (!await roles.RoleExistsAsync(role))
                await roles.CreateAsync(new IdentityRole(role));

        await EnsureOwnerAsync();
        await EnsureDevAdminAsync();

        if (demoData && !await db.Products.AnyAsync())
        {
            await SeedCatalogAsync();
            await SeedOrdersAsync();
            log.LogInformation("Demo products and orders added");
        }
        else if (demoData)
        {
            await UpgradeDemoImagesAsync();
        }
    }

    /// <summary>
    /// The first draft's demo photos were SVG files; they are now JPGs. Databases seeded before
    /// the change still point at the old files, so rewrite those links once (only /seed/ demo images).
    /// </summary>
    private async Task UpgradeDemoImagesAsync()
    {
        var images = await db.ProductImages.Where(i => i.Url.StartsWith("/seed/") && i.Url.EndsWith(".svg"))
            .ExecuteUpdateAsync(s => s.SetProperty(i => i.Url, i => i.Url.Replace(".svg", ".jpg")));
        var categories = await db.Categories.Where(c => c.ImageUrl != null && c.ImageUrl.StartsWith("/seed/") && c.ImageUrl.EndsWith(".svg"))
            .ExecuteUpdateAsync(s => s.SetProperty(c => c.ImageUrl, c => c.ImageUrl!.Replace(".svg", ".jpg")));
        var lines = await db.OrderItems.Where(o => o.ImageUrl != null && o.ImageUrl.StartsWith("/seed/") && o.ImageUrl.EndsWith(".svg"))
            .ExecuteUpdateAsync(s => s.SetProperty(o => o.ImageUrl, o => o.ImageUrl!.Replace(".svg", ".jpg")));
        if (images + categories + lines > 0)
            log.LogInformation("Updated {Count} demo image links from .svg to .jpg", images + categories + lines);
    }

    private async Task EnsureOwnerAsync()
    {
        if (await users.Users.AnyAsync()) return;
        var email = config["Seed:OwnerEmail"];
        var password = config["Seed:OwnerPassword"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            log.LogWarning("No admin account exists. Set Seed:OwnerEmail and Seed:OwnerPassword to create the first owner.");
            return;
        }

        var owner = new AdminUser { UserName = email, Email = email, FullName = config["Seed:OwnerName"] ?? "Owner", EmailConfirmed = true };
        var result = await users.CreateAsync(owner, password);
        if (!result.Succeeded)
        {
            // Don't take the whole site down for this (a weak Seed:OwnerPassword used to stop the API from starting).
            // The store still works; fix the password in the settings and restart to create the owner.
            log.LogError("Could not create the owner account {Email}: {Errors}. Check Seed:OwnerPassword (at least 8 characters with a number) and restart.",
                email, string.Join(" ", result.Errors.Select(e => e.Description)));
            return;
        }
        await users.AddToRoleAsync(owner, Roles.Owner);
        log.LogInformation("Created owner account {Email}", email);
    }

    /// <summary>
    /// An extra admin that signs in with a plain username (e.g. "admin") instead of an email.
    /// Set Seed:DevAdminUserName / Seed:DevAdminPassword in appsettings.Development.json (your computer) or
    /// appsettings.Local.json (online demo).
    /// An account that already exists is left as it is; its password is never changed from here.
    /// </summary>
    private async Task EnsureDevAdminAsync()
    {
        var userName = config["Seed:DevAdminUserName"];
        var password = config["Seed:DevAdminPassword"];
        if (string.IsNullOrWhiteSpace(userName) || string.IsNullOrWhiteSpace(password)) return;

        if (await users.FindByNameAsync(userName) is not null)
        {
            WarnIfOnline(userName);
            return;
        }

        var user = new AdminUser { UserName = userName, Email = userName + "@store.local", FullName = "Admin", EmailConfirmed = true };
        IdentityResult result;
        if (env.IsDevelopment())
        {
            // On your computer the password rules are relaxed (Identity:DevPasswords), so the normal path works.
            result = await users.CreateAsync(user, password);
        }
        else
        {
            // DELIBERATE DEMO SHORTCUT, chosen by the store owner: online this account may keep a weak password
            // such as "admin". We store the hash directly so the password rules are skipped for this one account only.
            // Every other account (owner, partners, password changes) still follows the normal rules.
            user.PasswordHash = users.PasswordHasher.HashPassword(user, password);
            result = await users.CreateAsync(user);
        }
        if (!result.Succeeded)
        {
            // Don't stop the site for this; say what to fix instead.
            log.LogError("Could not create the admin account '{UserName}': {Errors}",
                userName, string.Join(" ", result.Errors.Select(e => e.Description)));
            return;
        }
        await users.AddToRoleAsync(user, Roles.Owner);
        log.LogInformation("Created admin account '{UserName}'", userName);
        WarnIfOnline(userName);
    }

    private void WarnIfOnline(string userName)
    {
        if (env.IsDevelopment()) return;
        log.LogWarning("Demo admin account '{UserName}' is active with a weak password. " +
            "Remove Seed:DevAdmin* and change it before real customers use the site.", userName);
    }

    private record Demo(string Slug, string Category, string En, string Ar, decimal Price, decimal? Sale, bool Featured, string[] Sizes, (string En, string Ar, string Hex) Color, int DaysOld);

    private async Task SeedCatalogAsync()
    {
        var categories = new Dictionary<string, Category>
        {
            ["pajama-sets"] = new() { Slug = "pajama-sets", NameEn = "Pajama sets", NameAr = "أطقم بيجامات", SortOrder = 1,
                DescriptionEn = "Soft cotton and flannel sets for slow mornings", DescriptionAr = "أطقم قطن وفلانيل ناعمة لصباح هادي" },
            ["onesies"] = new() { Slug = "onesies", NameEn = "Onesies", NameAr = "أونسيز", SortOrder = 2,
                DescriptionEn = "One piece, hood up, warm all night", DescriptionAr = "قطعة واحدة، دافية طول الليل" },
            ["kids"] = new() { Slug = "kids", NameEn = "Kids", NameAr = "أطفال", SortOrder = 3,
                DescriptionEn = "Easy-on sets for little ones", DescriptionAr = "أطقم سهلة اللبس للصغيرين" },
            ["loungewear"] = new() { Slug = "loungewear", NameEn = "Loungewear", NameAr = "لبس البيت", SortOrder = 4,
                DescriptionEn = "Blanket hoodies for the sofa", DescriptionAr = "هوديز بطانية للكنبة" },
            ["bags"] = new() { Slug = "bags", NameEn = "Bags", NameAr = "شنط", SortOrder = 5,
                DescriptionEn = "Canvas totes for every day", DescriptionAr = "شنط قماش لكل يوم" },
        };
        db.Categories.AddRange(categories.Values);

        string[] adult = ["S", "M", "L", "XL"];
        string[] kids = ["2-3Y", "4-5Y", "6-7Y", "8-10Y"];
        string[] one = ["One size"];

        var demo = new Demo[]
        {
            new("cloud-plaid-set", "pajama-sets", "Cloud plaid set", "طقم كاروهات كلاود", 1450, 1090, true, adult, ("Oat", "شوفاني", "#C9B9A6"), 3),
            new("sage-check-set", "pajama-sets", "Sage check set", "طقم كاروهات أخضر", 1450, null, true, adult, ("Sage", "أخضر هادي", "#A9BBA8"), 8),
            new("midnight-stars-set", "pajama-sets", "Midnight stars set", "طقم نجوم الليل", 1599, null, true, adult, ("Navy", "كحلي", "#3E4A63"), 12),
            new("rosewater-dot-set", "pajama-sets", "Rosewater dot set", "طقم منقط وردي", 1390, 990, false, adult, ("Rose", "وردي", "#E8C4BE"), 20),
            new("oat-stripe-set", "pajama-sets", "Oat stripe set", "طقم مقلم بيج", 1290, null, false, adult, ("Cream", "كريمي", "#EADFCB"), 40),
            new("bear-hug-onesie", "onesies", "Bear hug onesie", "أونسي الدبدوب", 1750, null, true, adult, ("Cocoa", "كاكاو", "#A27B5C"), 2),
            new("bunny-cloud-onesie", "onesies", "Bunny cloud onesie", "أونسي الأرنب", 1750, 1390, true, adult, ("Ivory", "أوف وايت", "#F1EBE3"), 15),
            new("dino-dream-onesie", "onesies", "Dino dream onesie", "أونسي الديناصور", 1690, null, false, adult, ("Moss", "زيتي", "#8FAE8B"), 25),
            new("panda-nap-onesie", "onesies", "Panda nap onesie", "أونسي الباندا", 1690, null, false, adult, ("Snow", "أبيض", "#F2F0EC"), 50),
            new("little-star-kids-set", "kids", "Little star set", "طقم النجمة الصغيرة", 890, null, true, kids, ("Sky", "سماوي", "#BFD0DF"), 5),
            new("tiny-plaid-kids-set", "kids", "Tiny plaid set", "طقم كاروهات صغير", 850, 690, false, kids, ("Apricot", "مشمشي", "#E6B9A0"), 18),
            new("lemon-dot-kids-set", "kids", "Lemon dot set", "طقم منقط ليموني", 850, null, false, kids, ("Lemon", "ليموني", "#EFDDA0"), 33),
            new("fireside-hoodie", "loungewear", "Fireside blanket hoodie", "هودي بطانية دافي", 1990, null, true, one, ("Clay", "طوبي", "#B2756A"), 6),
            new("snowfield-hoodie", "loungewear", "Snowfield blanket hoodie", "هودي بطانية سنو", 1990, 1590, false, one, ("Chalk", "رمادي فاتح", "#E7E3DA"), 28),
            new("market-tote", "bags", "Market tote", "شنطة ماركت", 450, null, false, one, ("Sand", "رملي", "#D8C7A9"), 10),
            new("weekend-canvas-bag", "bags", "Weekend canvas bag", "شنطة ويك إند", 590, null, false, one, ("Pine", "أخضر غامق", "#6E8C86"), 45),
        };

        var rng = new Random(7);
        var now = DateTime.UtcNow;
        foreach (var d in demo)
        {
            var p = new Product
            {
                Slug = d.Slug,
                NameEn = d.En,
                NameAr = d.Ar,
                DescriptionEn = $"{d.En} in brushed cotton that gets softer with every wash. Relaxed fit, covered elastic waist, and seams finished flat so nothing rubs while you sleep.\n\nMachine wash cold, tumble dry low.",
                DescriptionAr = $"{d.Ar} من قطن ناعم بيبقى أنعم مع كل غسلة. قصة مريحة، وأستك مغطى، وخياطات مسطحة عشان مفيش حاجة تضايقك وانت نايم.\n\nغسيل بمية باردة، وتجفيف على حرارة هادية.",
                Price = d.Price,
                SalePrice = d.Sale,
                Category = categories[d.Category],
                IsFeatured = d.Featured,
                CreatedAtUtc = now.AddDays(-d.DaysOld),
            };
            p.Images.Add(new ProductImage { Url = $"/seed/{d.Slug}-1.jpg", SortOrder = 0 });
            p.Images.Add(new ProductImage { Url = $"/seed/{d.Slug}-2.jpg", SortOrder = 1 });
            foreach (var size in d.Sizes)
                p.Variants.Add(new ProductVariant
                {
                    Size = size,
                    ColorNameEn = d.Color.En,
                    ColorNameAr = d.Color.Ar,
                    ColorHex = d.Color.Hex,
                    Sku = $"{d.Slug}-{size}".ToUpperInvariant(),
                    Stock = rng.Next(0, 5) == 0 ? rng.Next(0, 3) : rng.Next(4, 25),
                });
            db.Products.Add(p);
        }

        // Category covers use a product image from that category.
        foreach (var c in categories.Values)
            c.ImageUrl = $"/seed/{demo.First(d => d.Category == c.Slug).Slug}-1.jpg";

        await db.SaveChangesAsync();
    }

    private async Task SeedOrdersAsync()
    {
        var variants = await db.ProductVariants.Include(v => v.Product).ToListAsync();
        var rng = new Random(11);
        string[] names = ["Mona Adel", "Karim Hassan", "Salma Fathy", "Omar Nabil", "Nour Samir", "Yasmine Ali", "Hany Mostafa", "Dina Farouk"];
        string[] govs = ["Cairo", "Giza", "Alexandria", "Dakahlia", "Sharqia", "Qalyubia"];
        var statuses = new[] { OrderStatus.Delivered, OrderStatus.Delivered, OrderStatus.Shipped, OrderStatus.Confirmed, OrderStatus.New, OrderStatus.Cancelled };

        for (var i = 0; i < 24; i++)
        {
            var created = DateTime.UtcNow.AddDays(-rng.Next(0, 14)).AddHours(-rng.Next(0, 12));
            var status = i < 3 ? OrderStatus.New : statuses[rng.Next(statuses.Length)];
            var order = new Order
            {
                Number = Guid.NewGuid().ToString("N"),
                CustomerName = names[rng.Next(names.Length)],
                Phone = "010" + rng.Next(10000000, 99999999),
                Governorate = govs[rng.Next(govs.Length)],
                City = "Nasr City",
                AddressLine = $"{rng.Next(1, 90)} Abbas El Akkad St, floor {rng.Next(1, 9)}",
                PaymentMethod = PaymentMethod.CashOnDelivery,
                PaymentStatus = status == OrderStatus.Delivered ? PaymentStatus.Paid : PaymentStatus.Pending,
                Status = status,
                CreatedAtUtc = created,
                UpdatedAtUtc = created,
            };
            foreach (var v in variants.OrderBy(_ => rng.Next()).Take(rng.Next(1, 4)))
                order.Items.Add(new OrderItem
                {
                    ProductId = v.ProductId, VariantId = v.Id,
                    ProductNameEn = v.Product!.NameEn, ProductNameAr = v.Product.NameAr,
                    Size = v.Size, ColorNameEn = v.ColorNameEn,
                    ImageUrl = $"/seed/{v.Product.Slug}-1.jpg",
                    UnitPrice = v.Product.CurrentPrice(DateTime.UtcNow), Quantity = rng.Next(1, 3),
                });
            order.Subtotal = order.Items.Sum(x => x.LineTotal);
            order.ShippingFee = order.Subtotal >= 1500 ? 0 : 70;
            order.Total = order.Subtotal + order.ShippingFee;
            db.Orders.Add(order);
        }
        await db.SaveChangesAsync();

        // Same numbering rule as real orders.
        foreach (var o in await db.Orders.ToListAsync()) o.Number = $"SF-{10000 + o.Id}";
        await db.SaveChangesAsync();
    }
}
