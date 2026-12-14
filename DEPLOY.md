# Putting the demo online

The store has two parts, hosted in two free places:

- **Backend** (ASP.NET Core API + SQL Server database) on **MonsterASP.NET**, free plan.
- **Frontend** (the Next.js store and admin panel) on **Vercel**, free plan.

Visitors only ever open the Vercel address. Vercel forwards `/api`, `/seed` and `/uploads` to the API behind the scenes,
so the browser never talks to MonsterASP directly and no extra cross-site setup is needed.

Do the backend first: the frontend needs its address.

## 1. Backend on MonsterASP.NET

1. Sign in at monsterasp.net and create a **website** on the free plan. Pick a name; the site gets an address like
   `http://<name>.runasp.net` or `http://<name>.flyasp.net` (for example `http://softly.flyasp.net`). Choose **.NET 10** if it asks for a version.
2. In the same panel, create a **SQL Server database**. Open its details and copy the **connection string**
   (server, database name, user and password).
3. On your computer, in `backend/src/Store.Api/`, copy `appsettings.Local.example.json` to a new file named
   `appsettings.Local.json` and fill it in:
   - `ConnectionStrings:Store`: the connection string from step 2.
   - `Seed:OwnerEmail` and `Seed:OwnerPassword`: the owner account for the online admin panel
     (at least 8 characters with a number). This is the login you will use online.
   - `Seed:DemoData`: keep `true` to fill the empty online store with the demo products.

   `appsettings.Local.json` is ignored by git, so your passwords never go to GitHub. It is published with the API,
   and it is only used online: on your computer (Development) the API keeps using your local database.
   Local test settings (`appsettings.Development.json`) are **not** published.
   - `Seed:DevAdminUserName` / `Seed:DevAdminPassword` (optional): an extra admin that signs in with a plain username,
     e.g. `admin` / `admin`. **Demo only:** anyone who guesses it gets full admin access. Remove both lines and delete
     that account in the admin panel before real customers use the site.
4. In the MonsterASP panel, open the website and download its **Web Deploy publish profile**.
5. In Visual Studio, right-click the **Store.Api** project > **Publish** > **Import profile**, and pick the file from step 4.
6. In the publish settings, keep **"Remove additional files at destination" turned OFF**.
   Otherwise every publish deletes the product photos uploaded on the server.
7. Click **Publish**. On the first start the API creates the database tables, the owner account and the demo products.
8. Check it works: open `http://<your-site>/seed/market-tote-1.jpg` (for example `http://softly.flyasp.net/seed/market-tote-1.jpg`) in a browser. You should see a bag photo.
   If you see an error page instead, check the connection string in `appsettings.Local.json` and publish again.

Optional: the free plan serves plain `http`. That is fine for the demo, because visitors use Vercel's `https` address.
If you want `https` on the `runasp.net` / `flyasp.net` address too, ask MonsterASP for SSL with a support ticket.

## 2. Frontend on Vercel

1. Make sure today's changes are pushed to GitHub (`main` branch).
2. Sign in at vercel.com > **Add New** > **Project** > import the GitHub repository.
3. Set **Root Directory** to `frontend`. Vercel detects Next.js by itself; leave the build settings as they are.
4. Under **Environment Variables** add one variable, for all environments:
   - `API_URL` = `http://<your-site>`, for example `http://softly.flyasp.net` (your MonsterASP address, no slash at the end).

   It is the only setting the frontend needs.
5. Click **Deploy**. When it finishes, Vercel shows the store's address, like `https://<project>.vercel.app`.
   If you change `API_URL` later, redeploy so the change takes effect.

## 3. Try it

- Store: `https://<project>.vercel.app` (English at `/en`, Arabic at `/ar`).
- Admin: `https://<project>.vercel.app/admin/login`. Sign in with the owner email and password from
  `appsettings.Local.json`. Then add your partners under **Partners**, so each person has their own login.

## Updating the demo later

- Frontend: push to `main`; Vercel builds and publishes by itself.
- Backend: in Visual Studio, **Publish** again (keep "Remove additional files at destination" OFF).
  Database changes (migrations) are applied automatically when the API starts.

## Good to know

- The free plans are for showing a demo. A real shop with customers needs paid plans (more memory, a database with
  backups, your own domain) and a proper place for product photos.
- On the free MonsterASP plan the API may go to sleep when nobody uses it; the first visit after that is slower.
