# New Store

An online store for pajamas, onesies, kids wear and bags. Customers shop in English or Arabic and pay cash on delivery. Business partners run the store from an admin panel.

The brand name **Softly** is a placeholder. Change it in `frontend/src/config/brand.ts` and the logo in `frontend/src/components/ui/Logo.tsx`.

| Part | Stack | Folder |
| --- | --- | --- |
| API | ASP.NET Core 10, EF Core 10, SQL Server, ASP.NET Identity | `backend/` |
| Store and admin panel | Next.js 16, React 19, TypeScript, Tailwind CSS 4, next-intl, Motion | `frontend/` |

## Run it locally

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download), [Node.js 22+](https://nodejs.org) and SQL Server (Express or Developer is fine).

### 1. API

```bash
cd backend/src/Store.Api
dotnet run
```

The API starts on http://localhost:5080. On first start it creates the `NewStore` database, applies migrations, and in Development adds 16 demo products, a few demo orders, and an owner account:

- Email: `owner@store.local`
- Password: `ChangeMe123`

The connection string is in `backend/src/Store.Api/appsettings.json`. The default uses Windows sign-in to `localhost`. Common variations:

```text
SQL Server Express:      Server=localhost\SQLEXPRESS;Database=NewStore;Trusted_Connection=True;TrustServerCertificate=True
SQL sign-in (or Docker): Server=localhost;Database=NewStore;User Id=sa;Password=...;TrustServerCertificate=True
```

To override it without editing the file, set the environment variable `ConnectionStrings__Store`, or use `dotnet user-secrets`.

### 2. Store and admin panel

```bash
cd frontend
npm install
npm run dev
```

- Store: http://localhost:3000 (English) and http://localhost:3000/ar (Arabic)
- Admin: http://localhost:3000/admin

The frontend forwards `/api`, `/seed` and `/uploads` to the API (see `frontend/next.config.ts`), so the browser only ever talks to one address. If the API runs somewhere else, set `API_URL` in `frontend/.env.local`.

`npm run build` needs the API running, because the home page is pre-rendered from real data.

## How the code is organised

```
backend/src
  Store.Domain           Entities and rules: Product, ProductVariant (size + colour + stock), Order, StoreSettings
  Store.Application      What the store does: CatalogService, OrderService, admin services, DTOs
  Store.Infrastructure   SQL Server (EF Core), Identity, file storage, payment providers, demo data
  Store.Api              Controllers, sign-in cookie, error handling

frontend/src
  app/[locale]/…         Store pages: home, shop, category (/c/…), product (/p/…), sale, search, cart, checkout, order, wishlist
  app/admin/…            Admin panel: overview, orders, products, categories, sales, delivery, partners
  components/store       Store UI (header, product card, filters, cart drawer, hero)
  components/admin       Admin UI building blocks
  messages/en.json, ar.json   Every word the customer sees, in both languages
  app/globals.css        Design tokens: colours, radii, motion
```

### Things you will probably change

- **Colours, corners, motion**: `frontend/src/app/globals.css` (`@theme` block). Components use the token names (`bg-accent`, `rounded-image`, `ease-soft`).
- **Texts**: `frontend/src/messages/*.json`.
- **Delivery fee and free-delivery amount**: admin panel → Delivery.
- **Adding a payment method** (Paymob, Fawry, cards): add a value to `PaymentMethod` in `Store.Domain/Orders/OrderStatus.cs`, implement `IPaymentProvider` in `Store.Infrastructure/Payments`, and register it in `Store.Infrastructure/DependencyInjection.cs`. If the provider returns a `RedirectUrl`, the checkout page already sends the customer there.
- **Storing photos in the cloud**: implement `IFileStorage` (S3, Azure Blob) and swap it for `LocalFileStorage` in `DependencyInjection.cs`.
- **Demo product images**: SVG placeholders drawn by `tools/seed-images/generate.py`. Upload real photos from the admin panel; the first photo is the main one and the second appears when a customer points at the product.

### Database changes

```bash
dotnet tool install -g dotnet-ef --version 10.0.*
cd backend
dotnet ef migrations add <Name> -p src/Store.Infrastructure -s src/Store.Api -o Persistence/Migrations
```

Migrations are applied automatically when the API starts.

## Admin roles

- **Owner**: everything, including adding and removing partners.
- **Partner**: products, categories, orders, sales and delivery settings.

Orders move New → Confirmed → Shipped → Delivered. Any order that isn't delivered yet can be cancelled, which puts the items back in stock. Marking a cash-on-delivery order as delivered also marks it as paid.

## Before going live

- Change the owner password, and remove `Seed:OwnerPassword` from `appsettings.Development.json`.
- Set `Seed:DemoData` to `false` (it is off outside Development by default).
- Serve both apps over HTTPS on the same domain (or keep the `/api` forwarding), so the admin sign-in cookie stays secure.
