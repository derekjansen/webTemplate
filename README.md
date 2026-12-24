# Sun & Fern Print Co. — shop website *(placeholder name)*

An online storefront for a sun-printing shop: browse products, add them to a cart, and send an **order request** for in-store pick-up. Staff log in to a dashboard to manage orders and products.

- **Client:** Angular 21 + NgRx (store, effects, entity), TypeScript, SCSS (no CSS framework)
- **Server:** Node + Express 5 (TypeScript), MongoDB via Mongoose, Nodemailer
- **Planning docs:** [TODO.md](TODO.md) (open questions and later features) and [PROGRESS.md](PROGRESS.md) (work log)

## Quick start (development)

Requires Node 22.12 or newer.

```bash
npm run setup      # install root, server and client dependencies
npm run dev        # starts the API (port 3000) and Angular (port 4200)
```

Open **http://localhost:4200**.

- No database install needed: in development the server starts its own local MongoDB (the first run downloads it, about a minute) and keeps data in `server/.data/db`.
- On the first run it adds the **30 placeholder products** and a dev admin login:
  **admin@example.com / changeme123** → http://localhost:4200/admin
- Emails (order confirmation plus the "new order" alert) are saved as HTML files in `server/.data/outbox/`. When online they're also sent to a free Ethereal test inbox, and a preview link is printed in the terminal. Nothing reaches real people.

Settings live in `server/.env` (copied from `server/.env.example`).

## Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Run API + Angular with live reload |
| `npm run build` | Production build of client and server |
| `npm start` | Run the production server (serves the built Angular app too) |
| `npm run seed` | Add placeholder products if there are none |
| `npm run seed:reset` | Delete all products and re-add the placeholders (stop the dev server first) |
| `npm run images` | Regenerate the placeholder product images |
| `npm run create-user -- --email x@y.com --name "Name" --role admin --password "long password"` | Create or update a staff login (`admin` or `employee`) |
| `npm run test:api` | API smoke test (65 checks; needs `npm run dev` running) |
| `npm run test:e2e` | Browser test using Microsoft Edge (39 checks plus screenshots in `tests/screenshots`) |

> The tests create real orders in the dev database. That's fine for development; reset with `npm run seed:reset` (products only) or delete `server/.data/` to start completely fresh.

## Project layout

```
client/                      Angular app
  src/app/
    core/                    API service, models, guard, interceptor
    state/                   NgRx: site, products, cart, checkout, auth, admin
    layout/                  Header, footer, public layout
    pages/                   Home, shop, product, cart, checkout, confirmation
    admin/                   Login, dashboard, orders, order detail, products, product editor, shop settings
    shared/                  Product card, logo, money pipe
  src/styles.scss            Design tokens + shared styles (brand colors live here)
server/
  src/config/shop.ts         Starting shop details (PLACEHOLDERS); the live ones are edited in the dashboard
  src/models/                Product, Order, User, Setting
  src/routes/                public.ts, auth.ts, admin.ts, schemas.ts (input validation)
  src/services/              Order logic, shop settings, email + templates
  src/seed/                  Placeholder catalog + image generator
  media/products/            Placeholder product images (generated SVGs)
  media/uploads/             Images uploaded from the dashboard (git-ignored)
tests/                       API smoke test + browser end-to-end test
```

## How things work

**Ordering:** The cart is stored in NgRx and saved to `localStorage`. At checkout the server **re-prices everything from the database** (the browser's prices are never trusted), reserves stock atomically, saves the order with a number like `SF-1001`, and sends two emails: a confirmation to the customer and an alert to `ORDER_ALERT_EMAILS`. No payment is taken yet.

**Order statuses:** `New → In progress → Ready for pick-up → Picked up`, or `Cancelled` from any open status (which puts the items back in stock). Every change is kept in the order's history with who made it and an optional note. The dashboard shows a badge and banner for new orders and checks every minute.

**Shop settings:** The owner edits the shop name, tagline, about text, address, phone, email, social links, opening hours and the pick-up/payment notes at **Dashboard → Shop settings**. They're stored in MongoDB (the `settings` collection) and used by the website and the emails right away. `server/src/config/shop.ts` only holds the starting values. Only the owner/admin can save; employees can view.

**Customer status emails (optional):** Also in Shop settings. When on, the customer gets an email when their order is marked *Ready for pick-up* (with address and hours) and/or when it's *Cancelled* (staff notes are never included). Both are on by default. The order's history shows "✉ customer emailed" when one was sent.

**Shop page:** Search, sorting (featured, newest, price, name) and an in-stock-only filter, all done in the browser and kept in the URL (`/shop?category=clothing&q=fern&sort=price-asc&instock=1`), so links and the back button work.

**Roles:** `admin` (owner) can do everything. `employee` can manage orders and edit products but can't delete products.

**Security measures:**
- Input validation with zod on every endpoint (strict schemas, type and length limits, unknown fields rejected), plus Mongoose `sanitizeFilter` and stripping of `$` keys to block NoSQL injection. This is the MongoDB version of "SQL injection" protection.
- HTML escaping of customer text in emails. Angular escapes everything it displays automatically, which prevents XSS.
- Passwords hashed with bcrypt. Login sessions are httpOnly, `SameSite=Strict` cookies, so scripts can't steal them and other sites can't forge requests.
- Rate limiting on the API, login and orders, plus a honeypot field against spam bots.
- Helmet security headers with a strict Content-Security-Policy.
- Uploads accept only JPG, PNG, WebP or AVIF (no SVG), up to 8 MB, and get random filenames.
- In production the server refuses to start without a strong `JWT_SECRET` and a real `MONGODB_URI`.

## Responsive design

There's one site, not separate mobile and desktop versions. Styles are written **mobile-first**: the base CSS is for phones, and `@media (min-width: …)` breakpoints add multi-column layouts on larger screens. CSS Grid and Flexbox handle layout, so there's no Bootstrap. That keeps the bundle small and the look custom.

## Deploying (summary; see TODO.md)

1. Create a MongoDB Atlas database and copy its connection string.
2. On the host, set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (a long random string), `PUBLIC_URL`, the SMTP settings and `ORDER_ALERT_EMAILS`.
3. Build with `npm run setup && npm run build` and start with `npm start`. One Node process serves both the API and the website.
4. Create the owner login with `npm run create-user -- --role admin ...`.
5. Move image uploads to cloud storage before relying on uploads in production.
