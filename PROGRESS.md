# Progress Log

Running log of work on the shop website. Newest entries at the bottom.
Before each new step, check `REVIEW.md` (if it exists) and address anything unresolved.

---

## Step 0: Planning and stack decisions (2026-12-22)

**Goal:** Agree on scope and stack before building.

**Decisions (from the planning conversation):**
- Frontend: Angular + NgRx (TypeScript). Backend: Node + Express (TypeScript). DB: MongoDB (Mongoose).
- One repo: `client/` + `server/`.
- Guest checkout only. Staff accounts with `admin` and `employee` roles; finer permissions later.
- Checkout makes an **order request** (no payment yet). Pick-up only for now.
- Two emails per order: confirmation to the customer and an alert to the owner (+ developer).
- Images stored locally for now. Placeholder branding and products (about 30) until real info arrives.
- Open items are tracked in `TODO.md`.

**Tests run:** none (planning only).

---

## Step 1: Project scaffolding (2026-12-22)

**Goal:** Create the repo layout and install dependencies.

**Changes:**
- `git init` in the repo root (no commits yet).
- `client/`: Angular **21** app (`ng new`, SCSS, routing, no SSR, no spec files) plus `@ngrx/store`, `@ngrx/effects`, `@ngrx/entity` and `@ngrx/store-devtools` (all v21).
  - *Why 21 and not 22:* Angular 22 requires Node ^22.22.3, and this machine has Node 22.14.0. Angular 21 supports Node ^22.12. Upgrading is on the TODO list.
- `server/`: Express 5, Mongoose 9, zod, helmet, express-rate-limit, jsonwebtoken, bcryptjs, cookie-parser, multer, nodemailer, compression and dotenv. Dev tools: tsx, TypeScript 5.9 (pinned to match Angular instead of TS 7), and mongodb-memory-server.
- `server/.env.example` copied to `server/.env` with dev defaults.

**Tests run:**
- `node -v` → v22.14.0. `npm view @angular/cli@22 engines` → needs node ^22.22.3, which confirmed the version decision.
- `ng new` and both `npm i` runs exited 0, with "found 0 vulnerabilities" on the server.

**Assumptions:**
- MongoDB isn't installed locally. In development the server starts an embedded MongoDB (`mongodb-memory-server`) that saves its data in `server/.data/db`. Production needs `MONGODB_URI` (e.g. Atlas).

---

## Step 2: Backend core (done)

**Goal:** Config, DB connection, models, security middleware, email and order logic.

**Changes so far:**
- `server/src/config/env.ts`: loads `.env`. In production it requires `JWT_SECRET` (32+ chars) and `MONGODB_URI`.
- `server/src/config/shop.ts`: **placeholder** shop name, address, hours and notes. This one file holds the shop info used by the site and the emails.
- `server/src/db/connect.ts`: connects to Mongo, falling back to the embedded dev DB. Sets `sanitizeFilter` to block NoSQL operator injection.
- Models: `Product` (prices in cents, stock, sizes, active flag, 4 categories), `Order` (item snapshot, statuses `new → in_progress → ready → completed`, `cancelled`, status history, human-readable `SF-1001` numbers), `User` (bcrypt hash, roles).
- Middleware: error handler (hides internal errors in production), zod body validation plus `$`/`.` key stripping, rate limits (API, login, orders), and auth (JWT in an httpOnly, SameSite=strict cookie that is re-checked against the DB on every request, plus a role guard).
- `services/email.ts`: SMTP if configured. Otherwise, in dev, a free Ethereal test inbox, and a copy of every email is always saved to `server/.data/outbox/`.
- `services/emailTemplates.ts`: customer confirmation and owner alert emails. Everything the customer typed is HTML-escaped.
- `services/orderService.ts`: the server recalculates prices from the DB, reserves stock atomically (rolling back on failure) and enforces status transitions. Cancelling restores stock.

- Routes: `routes/public.ts` (site info, products, product detail plus related items, `POST /orders` with a honeypot), `routes/auth.ts` (login/logout/me, with a dummy hash so unknown emails take as long as wrong passwords), `routes/admin.ts` (summary, orders list/detail/status/notes, product CRUD where delete is admin only, image upload accepting jpg/png/webp/avif only with random filenames and no SVG). Input schemas are in `routes/schemas.ts` (zod, strict).
- `app.ts`: helmet CSP, compression, JSON limit of 100kb, API rate limit, `no-store` on the API, `/media` static files, and the built Angular app with SPA fallback when `client/dist` exists.
- Seeding: `seed/products.ts` (30 placeholder products in 4 categories, some sold out or low stock), `seed/seedData.ts`, `npm run seed` / `seed:reset`, and an automatic seed plus dev admin on the first dev run.
- `seed/generateImages.ts` (`npm run images`): 90 cyanotype-style placeholder SVGs (3 per product: product shot, print close-up, tilted alternate) plus `media/site/hero.svg`.
- `scripts/createUser.ts` (`npm run create-user -- --email ... --name ... --role admin|employee --password ...`).

**Why placeholder art instead of Google image results:** images found on Google are copyrighted, so they shouldn't go into a real store's site, even temporarily, because placeholders tend to ship. Generated art has no licensing risk and matches the sun-print look. If we want real stock photos later, Unsplash or Pexels licenses allow that.

**Tests run:**
- `npx tsc --noEmit` → first run failed with 3 errors (`order.customer possibly undefined`). Fixed by making `customer` a required subdocument. Re-run → exit 0.
- `npm run images` → "Wrote 90 product images and 1 hero image". I rendered a contact sheet with headless Edge and checked it visually: all 14 item types are recognizable.
- `npm run dev` → local Mongo started, "Added 30 placeholder products", "Created dev admin login", "Listening on http://localhost:3000".
- API smoke test (scratchpad `api-smoke.mjs`, run with `node api-smoke.mjs`) → **48 passed, 0 failed**. It covers: product listing/filter/detail, the CSP header, path traversal on `/media`, order creation with a server-computed total, stock decrement, validation errors (size, email, extra `price` field, `$ne` operator, qty>20, empty cart, malformed JSON), sold-out 409, oversell rollback, the honeypot, auth (401s, NoSQL injection on login, httpOnly + SameSite=Strict cookie, forged cookie), summary, status transition rules, cancel restoring stock, staff notes, product CRUD, rejection of external image URLs, duplicate slug 409, inactive products hidden, SVG upload rejected, PNG upload renamed safely, and delete/logout.
- Emails: the log showed both emails saved to `server/.data/outbox/` and delivered to Ethereal test inboxes with preview links.

**Bugs found and fixed during testing:**
- Order numbers came out as `SF-1` instead of `SF-1001` (the counter default isn't applied on upsert with `$inc`). Now computed as `1000 + seq`. Existing dev data continues from the current counter.
- Outbox filenames could collide within the same millisecond, so I added a random suffix.
- Editing files with PowerShell 5.1 `Get-Content`/`Set-Content` corrupted UTF-8 characters (`—` became `â€”`) and added BOMs. I repaired all files with a node script, confirmed with `grep` that none remain, and re-ran tsc (ok). **From now on, edit files only with the editor tools or node.**

**Open questions:** see `TODO.md`.

---

## Step 3: Angular frontend with NgRx (done)

*REVIEW.md checked before starting: it doesn't exist.*

**Goal:** Build the public site (home, shop, product, cart, checkout, confirmation) and the staff dashboard (login, overview, orders, order detail, products, product editor).

**Changes:**
- Config: `angular.json` budgets raised, critical-CSS inlining turned off (it needs an inline `onload` handler, which our CSP blocks), and `proxy.conf.json` sends `/api` and `/media` from port 4200 to the API on 3000 in dev.
- `core/`: `models.ts` (types, status labels, allowed status actions mirroring the server), `api.service.ts` (all HTTP calls plus `apiError()`), `staff.guard.ts`, `session.interceptor.ts` (a 401 from `/api/admin` goes to the login page), `title.strategy.ts`.
- NgRx (`state/`), using `createFeature`, `createActionGroup` and functional effects:
  - `site`: shop info. `products`: entity adapter, load all/one, related items.
  - `cart`: add/set quantity/remove/clear, saved to localStorage by a meta-reducer. It also re-syncs prices and stock whenever products reload and caps quantities.
  - `checkout`: submit, then clear the cart, refresh stock and go to the confirmation page. On failure it refreshes stock so the cart shows current numbers.
  - `auth`: session check, login (redirects only inside `/admin`, which prevents open redirects), logout, session expired.
  - `admin`: summary, orders, order status/notes, product CRUD, notices/toasts. The public catalog refreshes after admin edits.
- Layout: sticky glass header with a cart badge and a mobile hamburger menu, footer with hours, address and links.
- Pages: Home (hero, featured, category tiles, "printed by the sun" process, visit card with today's hours highlighted and a directions link), Shop (category chips, in-stock first), Product (gallery with thumbnails, size picker, quantity limited by stock and what's already in the cart, related items), Cart, Checkout (reactive form, client and server validation messages, honeypot), Confirmation, 404.
- Admin: login, layout (sidebar on desktop, top bar on mobile, new-order badge and banner, summary polled every 60s, toasts), Overview (status tiles, open orders, low stock), Orders (status tabs, search), Order detail (next-step buttons, cancel with confirmation, note for history, staff notes, customer contact links, timeline), Products (search, category filter, inline stock edit, visible toggle), Product editor (photo upload/reorder/remove, price in dollars stored as cents, sizes, slug, delete for admins only).
- Styling: `styles.scss` design tokens, mobile-first breakpoints, no CSS framework. **Placeholder brand:** Prussian/cyanotype blue, warm paper and a marigold accent, with Fraunces + Inter fonts.

**Tests run:**
- `npx ng build` → first attempt **failed**: (1) passing whole state modules to `provideEffects` (they export actions too), (2) a `{message}` vs `{error}` mismatch in the checkout failure action, and 2 NG8102 warnings. Fixed by exporting an explicit effects object from each state file, mapping the fields, and tidying the template expressions. Re-run → **success**: initial bundle 364 kB raw / **~104 kB transferred**, all pages lazy-loaded.
- Caught by review before building: `selectSignal()` called inside `computed()`/`effect()` (it would create a new signal on every run) in the shop and checkout pages. Fixed. A checkout redirect effect could race with the post-order navigation, so I replaced it with an empty-cart message.

---

## Step 4: End-to-end testing, dev workflow, docs (done)

**Goal:** Prove the whole flow works in a real browser on desktop and mobile, make dev a single command, and write up the docs and TODO list.

**Changes:**
- Root `package.json`: `setup`, `dev` (concurrently runs API + Angular), `build`, `start`, `seed`, `seed:reset`, `images`, `create-user`, `test:api` and `test:e2e`. Root `.gitignore` covers `.env`, `server/.data/`, uploads, `dist`, `node_modules` and test screenshots.
- `tests/api-smoke.mjs` (48 checks) and `tests/e2e.mjs` (30 checks, using playwright-core with the installed Microsoft Edge, so no browser download). Both were moved into the repo from the scratchpad.
- `server/src/seed/seedData.ts`: `estimatedDocumentCount()` → `countDocuments()` (see bugs below).
- `server/src/middleware/rateLimits.ts`: limits relaxed in development only (production limits unchanged: 300/min API, 10 login failures per 15 min, 10 orders per hour per IP) so the test suites can be re-run.
- `README.md` and `TODO.md` written.

**Tests run (actual results):**
- First browser run → crashed with `ERR_CONNECTION_REFUSED` because the server failed to start (bug 1 below). After the fix: **27 passed, 2 failed**. Both failures were problems in the test: it checked the "choose a size" message before zoneless change detection rendered it, and it treated the two *expected* 401s (session check before login, deliberate wrong password) as errors. I fixed the test → 29/30. The remaining failure was the test not being re-runnable (it expected the original price after a previous run changed it). Fixed → **30 passed, 0 failed** against the production build on port 3000.
- Against the dev server (`npm run dev`, port 4200 through the proxy): `curl` → `/shop` 200, `/api/health` `{"ok":true}`, `/media/...svg` 200. E2E → one failure because earlier runs had bought the crossbody down to 0 stock, so the page correctly hid "Add to cart". I switched the test to a high-stock item. Then one timing failure where the "Loading…" row was counted as a product row, so the test now waits for real rows. Then **30 passed, 0 failed, twice in a row**.
- After relaxing the dev rate limits: `npm run test:api` → **48 passed, 0 failed**; `npm run test:e2e` → **30 passed, 0 failed**.
- `npm run build` (server, tsc) → exit 0, 24 JS files. `npx tsc --noEmit` → ok.
- `git status`: `.env`, `server/.data`, uploads, `dist` and `node_modules` are all ignored. **Nothing committed yet.**
- I looked at the screenshots myself (home desktop, product, order detail, product mobile): the layouts render correctly. In full-page screenshots, lazy-loaded images below the fold appear blank and the admin sidebar looks offset; both are artifacts of the screenshot tool.

**Bugs found and fixed:**
1. After the dev MongoDB was killed uncleanly (stopping the server), `estimatedDocumentCount()` returned 0 even though products existed, so the auto-seed tried to insert duplicates and the server crashed. Fixed by using the exact `countDocuments()`.
2. While editing the test file, a JS `replace()` replacement string containing `$'` (a special pattern) duplicated part of the file. I repaired it by line slicing and verified with `node --check`. That was a test-file mistake only; no app code was affected.

**Assumptions / notes:**
- `npm run seed:reset` must run with the dev server **stopped** (the embedded DB folder can only be opened by one process). This is documented in the README.
- The test suites write real orders into the dev DB. That's fine for development; delete `server/.data/` for a clean slate.
- Product images are generated placeholders, not photos from Google (copyright). See Step 2.
- I couldn't test production mode end to end because it requires a real `MONGODB_URI` (Atlas). The server compiles, and the env checks that refuse unsafe production configs are in place.

**Open questions:** all collected in `TODO.md` (the "Questions for the owner" section).

## Step 5: Fix, quick stock edit wiped product images (reported by user)

**Goal:** Changing a product's stock from the admin products list made its photos disappear on the shop.

**Cause:** `productPatchSchema` was `productInputSchema.partial()`. In zod 4, `.partial()` keeps `.default()`s, so a PATCH body of `{ stock: 5 }` parsed to `{ stock: 5, images: [], description: '', sizes: [], featured: false, active: true }`. That erased images, description and sizes, cleared "featured" and unhid hidden products. The full edit form sends every field, so it never showed the bug; the quick stock edit (and the show/hide toggle) send one field.

**Changes:**
- `server/src/routes/schemas.ts`: product fields are now defined once with no defaults. The create schema adds the defaults; the patch schema is a plain `.partial()` of the default-free fields.
- `tests/api-smoke.mjs`: the test product is now created with description, sizes and featured, and a new check makes sure a stock-only PATCH leaves every other field alone (including `active: false`).
- Local dev DB: restored images, description, sizes and featured from the seed data for the two products that were damaged (`fern-frond-tee`, `fern-leather-crossbody`). Their stock was kept. This was a one-off script, not committed.

**Tests:**
- `npx tsc --noEmit` (server): OK
- `npx tsx` parse check: `productPatchSchema.parse({stock:5})` gives `{ stock: 5 }`; the create schema still fills in defaults.
- `npm run test:api`: 49 passed, 0 failed (new check included)
- `npm run test:e2e`: 30 passed, 0 failed
- `GET /api/products/fern-frond-tee`: its 3 images are back

**Open questions/assumptions:** none.

## Step 6: Shop page search and sorting, shop settings in the dashboard, optional status emails

**Goal (user request):** (3) sorting and filters on the shop page, and (4) editing shop info from the dashboard, since neither depends on the owner's answers. Also (1) customer emails on status changes, but as an option she can switch off.

No REVIEW.md exists, so there was nothing to address first.

**Changes:**
- **Shop page** (`client/src/app/pages/shop.page.ts`): a search box (name, description, category and sizes; ignores case and accents, matches every word), sorting (Featured, Newest, Price low to high, Price high to low, Name), an "In stock only" box, a "Clear filters" link, and a "Nothing matches" empty state. Everything is stored in the URL (`?category=&q=&sort=&instock=1`). The category chips now keep the other filters. Search updates instantly, and the URL catches up 300 ms after typing stops, replacing the history entry so typing doesn't fill the back button. Filtering happens in the browser because the whole catalog is already loaded. `createdAt` was added to the public product fields for "Newest".
- **Shop settings:**
  - Server: new `Setting` model (key/value), `services/settings.ts` (an in-memory cache with the defaults merged in, so fields added later get default values), `shopSettingsSchema` (strict; http(s) links only, so no `javascript:`; times like `9:00 AM`; each day needs both times or neither; Monday to Sunday in order), `GET /api/admin/settings` for any staff member, and `PUT /api/admin/settings` for admins only. `/api/site` now reads from settings and leaves out the notification switches. `config/shop.ts` now only holds the defaults, plus `formatAddress`/`formatHours` helpers.
  - Client: `admin/settings.page.ts` (reactive form, native time inputs converted to and from "9:00 AM", a "Closed" checkbox for each day, read-only for employees, Save disabled until something changes), NgRx actions and effects in `admin.state.ts`, and a reload of the public site info after saving so the header, footer and home page update straight away. Added the route and the sidebar link.
  - Public pages now hide a blank phone, email, Instagram or Facebook link, and show address line 2 on the home page.
- **Optional customer status emails:** `orderReadyEmail` (items, address, weekly hours) and `orderCancelledEmail` (never includes staff notes). Both are sent from `changeOrderStatus` only when switched on in settings (both default to on). Each history entry stores `customerEmailed`, and the order detail page shows "✉ customer emailed". The email templates now take the live settings instead of importing constants, and skip the phone line when there's no phone number. The confirmation page now says "We'll let you know when it's ready", since the email can be turned off.
- **Fixes along the way:**
  - The order emails after checkout were started with `void` from an async function that now reads the DB, so a failure there would have been an unhandled rejection. Added `.catch`.
  - The sort dropdown showed "Featured" when the page was opened from a link with `?sort=name`. The `[value]` on the `<select>` was applied before its options existed; it now uses `[selected]` on each option. The new E2E check caught this.
  - The E2E mobile-menu check was flaky (it ran before zoneless change detection had updated the page). It now waits for the selector.

**Tests:**
- `npx tsc --noEmit` (server): OK. `ng build`: OK with no warnings (settings page chunk 10.9 kB raw / 3.5 kB transfer).
- `npm run test:api`: **65 passed, 0 failed** (16 new). The new checks cover: site info has no notification switches; login required to save; `javascript:` link, bad time, half-closed day and unknown field are all rejected; the new name shows on the public site; with the ready email off there's no email and history says `customerEmailed:false`; with the cancel email on, an email is sent that uses the new shop name and doesn't contain the staff note; with the ready email on, the email has the hours and the customer's name is escaped; settings are restored at the end. (A `$where` key gets stripped by the sanitizer before validation, so the test uses a plain unknown key.)
- `npm run test:e2e`: **39 passed, 0 failed**, run twice (9 new): search, sort with search kept, in stock only, clear filters, filters restored from a link, 7 day rows, Save disabled until changed, tagline shows live on the home page, settings restored.
- I looked at the screenshots `02b-shop-search.png` and `12b-settings.png`; both look right.

**Open questions/assumptions:**
- Both status emails are **on by default**. The owner can switch them off (now an owner question in TODO.md).
- The settings cache is per process, which is fine for one server. If we ever run several instances, the cache needs a TTL.
- Employee permissions for settings are enforced on the server (`requireRole('admin')`) but not tested, because the tests have no employee login (added to TODO).
