# TODO & Open Questions

Everything we've said "later" to, plus the questions that still need answers.
Tick items off as we go.

---

## ❓ Questions for the owner

### Business and branding
- [ ] Shop name, logo, colors and any style she likes. *(Placeholder brand "Sun & Fern Print Co." is used everywhere for now. The name is editable in Dashboard → Shop settings; the logo is in in `client/src/app/shared/logo.ts` and `client/public/favicon.svg`, colors in `client/src/styles.scss`.)*
- [ ] Real address, phone, email, shop hours and social links. *(She can enter these herself in Dashboard → Shop settings.)*
- [ ] What is the 4th product category? *(Placeholder: "Home & Paper". Known so far: Clothing, Leather bags, Ornaments.)*
- [ ] Does she already sell online (Etsy, Instagram, Facebook, Square)? Should we import from there?
- [ ] Does she already track orders or inventory somewhere (Square POS, a spreadsheet, paper)? This decides whether our dashboard replaces it or connects to it.

### Products
- [ ] Real product list: names, prices, stock counts, descriptions and photos (starting with about 30).
- [ ] Is each item stocked, one-of-a-kind, or made to order? What's the usual turnaround? *(Placeholder text says 3–5 days.)*
- [ ] Shirts have sizes. Do bags or other items come in colors or options?
- [ ] Does she take custom or personalized orders? What would that look like?

### Orders and operations
- [ ] Do the order statuses fit how she works? *(Currently: New → In progress → Ready for pick-up → Picked up, plus Cancelled.)*
- [ ] Does she want the "ready for pick-up" and "cancelled" customer emails? *(Both on now; she can switch them off in Shop settings. If she turns off the ready email, update the pick-up note, which says "We will email you when your order is ready".)*
- [ ] Will she have an employee? We need names and emails for their logins.
- [ ] Return/refund policy, and anything else she wants customers to know.

### Ownership and hand-off
- [ ] Who owns the accounts (hosting, domain, database, email)? *Recommendation: she owns them all and adds you as a collaborator.*
- [ ] Who maintains the site after launch, and how are changes requested?

---

## 🔜 Later: planned features

### Payments
- [ ] Add a payment processor (probably **Square**, especially if she uses Square in the shop; Stripe is the alternative).
- [ ] Mark orders paid or unpaid automatically. *(The order model already has `paymentStatus`.)*
- [ ] Change the "order request" wording to a real checkout once payment works.

### Shipping and tax
- [ ] Shipping: collect addresses, set rates, choose between shipping and pick-up at checkout. *(Pick-up only for now.)*
- [ ] Sales tax calculation (Square or Stripe Tax can handle it).

### Products
- [ ] Combine separate listings into one product with options (e.g. one bag with color choices).
- [ ] Inventory per size or option. *(Stock is per product right now; sizes are a simple choice.)*
- [ ] Custom or personalized items (details TBD with the owner).
- [x] Sorting and more filters on the shop page (price, newest, in stock only, search).
- [ ] Price range filter, if the catalog grows enough to need it.

### Images
- [ ] Replace the generated placeholder art with real product photos.
- [ ] Move image storage from local disk (`server/media/uploads`) to cloud storage (Cloudinary or S3). This is needed for most hosts, because local disk can be wiped on redeploy.
- [ ] Resize and compress uploads automatically.

### Emails and notifications
- [ ] Production email: either a Gmail "App Password" (free and simple), or Resend/Postmark with the shop's own domain (better deliverability, needs SPF/DKIM DNS records).
- [x] Email the customer when their order status changes: Ready for pick-up and Cancelled, each switchable in Shop settings.
- [ ] Once payments exist, update the cancellation email (it currently says "No payment was taken") and think about refunds.
- [ ] Optional: text message alerts.

### Owner dashboard
- [ ] Manage staff logins in the dashboard. *(Today: `npm run create-user`.)*
- [ ] Finer role permissions for employees. *(Today the only restriction is that employees can't delete products.)*
- [ ] Password reset ("forgot password").
- [x] Edit shop info (hours, address, notes) from the dashboard instead of a code file.
- [ ] Holiday or special closing hours (one-off dates) on top of the weekly hours.
- [ ] Sales reports and simple analytics.

### Hosting and launch
- [ ] Choose hosting. Any Node host works: Render, Railway, Fly.io or a small VPS. Pair it with **MongoDB Atlas** (free tier).
- [ ] Buy a domain and set up HTTPS (most hosts do HTTPS automatically).
- [ ] Set production env vars: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `PUBLIC_URL`, SMTP settings and `ORDER_ALERT_EMAILS`.
- [ ] Create the real owner login with `npm run create-user` and **don't** use the dev admin.
- [ ] Database backups (Atlas includes them).
- [ ] Legal pages: privacy policy, returns/refunds and terms.
- [ ] SEO: page titles/descriptions per product, a sitemap, social share images, and prerendering product pages. Also set up a Google Business Profile.
- [ ] A map embed on the Visit section once the real address is known.

### Tech upkeep
- [ ] Upgrade Node to 22.22+ (or 24 LTS), then Angular and NgRx to v22. *(We're on Angular 21 because this PC has Node 22.14.)*
- [ ] Turn the smoke tests in `tests/` into a proper automated test suite and run them in CI.
- [ ] Test employee permissions (can't delete products or save shop settings). The tests only log in as the admin today.
- [ ] Order confirmation page after a refresh. *(Details show only right after ordering; the order number always shows.)*
- [ ] Accessibility review (keyboard and screen reader pass).
- [ ] Consider self-hosting the fonts instead of loading them from Google Fonts.
