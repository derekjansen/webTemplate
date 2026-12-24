# CLAUDE.md

Online shop for a friend's mom who sun-prints (cyanotype) clothing, leather bags, ornaments and one more category we don't know yet. Customers browse, add to a cart, and send an **order request** for pick-up (no payment yet). Staff manage orders, products and shop settings in a dashboard.

Read these before starting:
- **README.md**: setup, commands, how things work, security measures.
- **TODO.md**: open questions for the owner, plus everything deferred (payments, shipping, tax, hosting...).
- **PROGRESS.md**: the step-by-step work log.

## Standing instructions (from the user)

- **Keep PROGRESS.md up to date.** After each meaningful step, append the goal, what changed and why, the test commands you ran with their **actual** results, and any open questions or assumptions.
- **Check REVIEW.md before starting a new step.** If it exists, deal with anything unresolved in it first.
- **Commit only when asked.** Work happens on `master`.
- **Add new items to TODO.md** whenever we defer something or turn up a question for the owner.
- **The owner should be able to change things herself**, with no developer call and no rebuild. Text or behavior she might want to change goes in the DB-backed **Shop settings** (`server/src/models/Setting.ts`, `server/src/services/settings.ts`, `client/src/app/admin/settings.page.ts`), not in hard-coded copy. Optional behaviors get an on/off switch there (as the ready/cancelled customer emails do). Still hard-coded and worth moving later: categories, home page headings and hero, shop page intro, logo and colors, email wording.
- **Tentative plan:** keep this repo as a reusable store template, with a fork or separate build for her real shop. Nothing is decided; don't restructure until asked.

## Stack and versions

- Client: **Angular 21** (standalone, zoneless, signals, inline templates) + **NgRx 21** (createFeature, createActionGroup, functional effects exported as objects like `adminEffects = {...}`). Mobile-first SCSS with design tokens in `client/src/styles.scss`, no CSS framework.
- Server: Express 5, Mongoose 9, zod 4, TypeScript (NodeNext ESM, so imports use `.js`), run with `tsx watch` in dev.
- We're on Angular 21, not 22, because the original PC has Node 22.14 and Angular 22 needs Node ≥22.22. On a machine with newer Node, the upgrade is a TODO item.

## Running it

```bash
npm run setup        # installs root + server + client
npm run dev          # API :3000 + Angular :4200 (proxy for /api and /media)
```
- Dev needs no `.env` (the defaults work). Copy `server/.env.example` to `server/.env` to change settings. `.env` is git-ignored, so it doesn't come along in the repo.
- With `MONGODB_URI` blank, dev starts a local MongoDB through mongodb-memory-server on **port 27027** (db `shop`) and stores it in `server/.data/db` (git-ignored). A fresh clone auto-seeds 30 products and the dev admin `admin@example.com` / `changeme123`.
- Emails in dev go to Ethereal plus `server/.data/outbox/*.html`. Real email needs `SMTP_*` (for example a Gmail app password), and the server must be restarted after editing `.env`.
- Production requires `NODE_ENV=production`, `MONGODB_URI` (Atlas) and a `JWT_SECRET` of 32+ characters. Create staff with `npm run create-user` (there's no default login in production).

## Tests (dev servers must be running)

- `npm run test:api`: Node fetch smoke test, **65 checks**. It writes real orders to the dev DB and reads `server/.data/outbox`.
- `npm run test:e2e`: playwright-core with installed **Microsoft Edge** (`channel: 'msedge'` in `tests/e2e.mjs`), **39 checks**, with screenshots in `tests/screenshots/` (git-ignored). Without Edge (e.g. on a Mac), change the channel to `'chrome'` or install a Playwright browser.
- Also run `npx tsc --noEmit` in `server/` and `npx ng build` in `client/` (the build should be warning-free).
- Zoneless timing: in E2E, use `waitForSelector`/`waitForFunction` after clicks, not an immediate `isVisible`.

## Gotchas we already hit

- **zod 4 `.partial()` keeps `.default()`s.** A PATCH built from a create schema overwrote fields with defaults (bug: a stock edit wiped images). Patch schemas use default-free fields (see `productFields` in `server/src/routes/schemas.ts`).
- **Mongoose `sanitizeFilter` is on globally.** Intentional operator queries need `mongoose.trusted({...})`. `$`-prefixed body keys are stripped before validation, so a test for "unknown field rejected" must use a plain key.
- **Angular `<select [value]>`** is applied before the `@for` options exist. Use `[selected]` on each option.
- **Don't call `store.selectSignal` inside `computed`/`effect`.** Create the signals as fields.
- **Fire-and-forget async work** (emails) needs `.catch(...)`, or an unhandled rejection can crash Node.
- **Use `countDocuments()`, not `estimatedDocumentCount()`, for "is the DB empty"** (the latter returned 0 after an unclean shutdown and caused a duplicate seed).
- **On Windows, don't edit files with PowerShell `Get-Content`/`Set-Content`.** It garbles UTF-8 (`—` becomes `â€”`) and adds a BOM. Use the editor tools or node.
- **Images:** the 90 product SVGs are generated placeholders (`npm run images`), on purpose: we don't use photos found online (copyright). Uploads go to `server/media/uploads` (git-ignored, local disk only; moving to cloud storage is a TODO).

## Security conventions (keep them)

Every request body goes through a strict zod schema (`validateBody`). Prices are re-computed on the server. Stock is reserved atomically with rollback. Staff auth is a JWT in an httpOnly SameSite=Strict cookie, re-checked against the DB. Customer text is escaped in emails (`esc()`). Uploads are limited to jpg/png/webp/avif (no SVG) with random filenames. Links in settings must be http(s). Owner-only actions use `requireRole('admin')` on the server, not just hidden buttons.
