// End-to-end browser test (uses the Microsoft Edge installed on this PC via playwright-core).
// Start the app first (npm run dev), then: npm run test:e2e  (screenshots go to tests/screenshots)
// NOTE: places real orders and edits a product price in the dev database.
// Usage: node e2e.mjs [baseUrl] [screenshotDir]
import { chromium } from 'playwright-core';

const BASE = process.argv[2] || 'http://localhost:3000';
const OUT = process.argv[3] || '.';
let pass = 0, fail = 0;
const check = (name, cond, extra = '') => {
  if (cond) { pass++; console.log(`PASS ${name}`); } else { fail++; console.log(`FAIL ${name} ${extra}`); }
};

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const consoleErrors = [];
function watch(page, label) {
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`[${label}] ${m.text()}`); });
  page.on('pageerror', (e) => consoleErrors.push(`[${label}] pageerror ${e.message}`));
}

// ---------- Desktop customer flow ----------
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const page = await ctx.newPage();
watch(page, 'desktop');

await page.goto(BASE + '/');
await page.waitForSelector('app-product-card');
check('home: title', (await page.title()).includes('Sun & Fern'));
check('home: featured products shown', (await page.locator('app-product-card').count()) >= 4);
check('home: hours shown', (await page.locator('#visit .hours li').count()) === 7);
await page.screenshot({ path: `${OUT}/01-home-desktop.png`, fullPage: true });

await page.click('header >> text=Shop');
await page.waitForURL('**/shop');
await page.waitForSelector('app-product-card');
check('shop: 30 products', (await page.locator('app-product-card').count()) === 30);
await page.click('.chips >> text=Ornaments');
await page.waitForURL('**/shop?category=ornaments');
check('shop: ornaments filter', (await page.locator('app-product-card').count()) === 7);
await page.screenshot({ path: `${OUT}/02-shop-ornaments.png` });

// Search, sort and in-stock filter (all in the URL)
const catalog = await (await fetch(BASE + '/api/products')).json();
const cardCount = () => page.locator('app-product-card').count();
await page.goto(BASE + '/shop');
await page.waitForSelector('app-product-card');
await page.fill('.search input', 'ginkgo');
await page.waitForURL('**/shop?q=ginkgo');
const ginkgoExpected = catalog.filter((p) => (p.name + ' ' + p.description).toLowerCase().includes('ginkgo')).length;
check('shop: search', ginkgoExpected > 0 && (await cardCount()) === ginkgoExpected, `${await cardCount()} vs ${ginkgoExpected}`);
await page.selectOption('select.sort', 'price-asc');
await page.waitForURL('**sort=price-asc**');
const prices = (await page.locator('app-product-card .price').allTextContents()).map((t) => Number(t.replace(/[^0-9.]/g, '')));
check('shop: sort price low to high (search kept)', prices.length === ginkgoExpected && prices.every((p, i) => i === 0 || prices[i - 1] <= p), prices.join(','));
await page.goto(BASE + '/shop?instock=1');
await page.waitForSelector('app-product-card');
check('shop: in stock only', (await cardCount()) === catalog.filter((p) => p.stock > 0).length);
await page.fill('.search input', 'zzzznothing');
await page.waitForSelector('text=Nothing matches');
await page.click('.empty >> text=Clear filters');
await page.waitForFunction(() => document.querySelectorAll('app-product-card').length === 30);
check('shop: clear filters', (await page.inputValue('.search input')) === '' && !page.url().includes('instock'));
await page.goto(BASE + '/shop?q=fern&sort=name&category=clothing');
await page.waitForSelector('app-product-card');
check('shop: filters restored from a link', (await page.inputValue('.search input')) === 'fern' && (await page.inputValue('select.sort')) === 'name');
await page.screenshot({ path: `${OUT}/02b-shop-search.png` });

await page.goto(BASE + '/shop/fern-frond-tee');
await page.waitForSelector('h1:has-text("Fern Frond Tee")');
check('product: title in tab', (await page.title()).startsWith('Fern Frond Tee'));
await page.click('button:has-text("Add to cart")');
check('product: size required', !!(await page.waitForSelector('text=Please choose a size', { timeout: 3000 }).catch(() => null)));
await page.click('.size:has-text("M")');
await page.click('.thumb >> nth=1');
await page.click('.qty button[aria-label="Increase"]');
await page.click('button:has-text("Add to cart")');
await page.waitForSelector('text=Added to your cart');
check('product: header badge shows 2', (await page.textContent('.badge'))?.trim() === '2');
check('product: related items', (await page.locator('.related app-product-card').count()) > 0);
await page.screenshot({ path: `${OUT}/03-product.png`, fullPage: true });

// Add a no-size product via its page
await page.goto(BASE + '/shop/leaf-leather-keychain');
await page.click('button:has-text("Add to cart")');
await page.waitForSelector('text=Added to your cart');

// Cart persists across reload
await page.goto(BASE + '/cart');
await page.reload();
await page.waitForSelector('.line');
check('cart: 2 lines after reload (localStorage)', (await page.locator('.line').count()) === 2);
check('cart: subtotal $94.00', (await page.textContent('.summary .total'))?.includes('$94.00'), await page.textContent('.summary .total'));
await page.screenshot({ path: `${OUT}/04-cart.png`, fullPage: true });

await page.click('text=Continue to checkout');
await page.waitForURL('**/checkout');
await page.click('button:has-text("Submit order request")');
check('checkout: client validation', await page.isVisible('text=Please enter your name'));
await page.fill('#name', 'Jamie Tester');
await page.fill('#email', 'jamie@example.com');
await page.fill('#phone', '555-222-3333');
await page.fill('#notes', 'Can I pick up Saturday?');
await page.screenshot({ path: `${OUT}/05-checkout.png`, fullPage: true });
await page.click('button:has-text("Submit order request")');
await page.waitForURL('**/order/SF-*');
const orderNumber = page.url().split('/order/')[1];
check('confirmation: page shown', await page.isVisible('text=Thank you, Jamie!'));
check('confirmation: cart emptied', (await page.locator('.badge').count()) === 0);
await page.screenshot({ path: `${OUT}/06-confirmation.png`, fullPage: true });

// 404 page + deep link refresh (SPA fallback)
await page.goto(BASE + '/does-not-exist');
check('404 page', await page.isVisible('text=This page wandered off'));

// ---------- Admin flow ----------
await page.goto(BASE + '/admin');
await page.waitForURL('**/admin/login**');
check('admin: redirected to login', page.url().includes('/admin/login'));
await page.screenshot({ path: `${OUT}/07-login.png` });
await page.fill('#email', 'admin@example.com');
await page.fill('#password', 'wrong-password');
await page.click('button:has-text("Sign in")');
await page.waitForSelector('.alert.error');
check('admin: wrong password message', (await page.textContent('.alert.error'))?.includes('incorrect'));
await page.fill('#password', 'changeme123');
await page.click('button:has-text("Sign in")');
await page.waitForURL(BASE + '/admin');
await page.waitForSelector('.stat');
check('admin: new-order banner', await page.isVisible('.banner'));
await page.screenshot({ path: `${OUT}/08-dashboard.png`, fullPage: true });

await page.click(`text=${orderNumber}`);
await page.waitForSelector(`h1:has-text("${orderNumber}")`);
check('order detail: customer note shown', await page.isVisible('text=Can I pick up Saturday?'));
await page.fill('.note', 'Started printing');
await page.click('button:has-text("Start working on it")');
await page.waitForSelector('.pill.big.status-in_progress');
check('order detail: status changed', true);
check('order detail: history note', await page.isVisible('.timeline >> text=Started printing'));
await page.fill('textarea', 'Customer prefers Saturday morning');
await page.click('button:has-text("Save notes")');
await page.waitForSelector('.toast:has-text("Notes saved")');
check('order detail: staff notes saved', true);
await page.screenshot({ path: `${OUT}/09-order-detail.png`, fullPage: true });

await page.click('nav >> text=Orders');
await page.waitForSelector('tbody tr');
check('orders list: shows orders', (await page.locator('tbody tr').count()) >= 1);
await page.screenshot({ path: `${OUT}/10-orders.png` });

await page.click('nav >> text=Products');
await page.waitForSelector('tbody tr td.img');
await page.waitForFunction(() => document.querySelectorAll('tbody tr td.img').length >= 30);
check('products list: 30 rows', (await page.locator('tbody tr').count()) === 30);
await page.screenshot({ path: `${OUT}/11-products.png` });
await page.click('a.name:has-text("Fern Card Wallet")');
await page.waitForSelector('#price');
await page.waitForFunction(() => /^\d+\.\d{2}$/.test(document.querySelector('#price').value));
check('product edit: price prefilled', true);
const newPrice = (40 + Math.floor(Math.random() * 10) + 0.5).toFixed(2);
await page.fill('#price', newPrice);
await page.click('button:has-text("Save changes")');
await page.waitForURL('**/admin/products');
await page.waitForSelector('.toast:has-text("Saved")');
check("product edit: saved", (await page.locator("tr:has-text(\"Fern Card Wallet\")").textContent())?.includes("$" + newPrice));
await page.goto(BASE + '/admin/products/new');
await page.waitForSelector('#name');
await page.screenshot({ path: `${OUT}/12-product-new.png`, fullPage: true });

// Shop settings: change the tagline, see it on the site, put it back.
await page.click('nav >> text=Shop settings');
await page.waitForSelector('#tagline');
await page.waitForFunction(() => document.querySelector('#tagline').value.length > 0);
check('settings: 7 days of hours', (await page.locator('.day').count()) === 7);
check('settings: save disabled until changed', await page.isDisabled('button:has-text("No changes")'));
const oldTagline = await page.inputValue('#tagline');
await page.fill('#tagline', 'E2E tagline check');
await page.click('button:has-text("Save settings")');
await page.waitForSelector('.toast:has-text("Shop settings saved")');
await page.screenshot({ path: `${OUT}/12b-settings.png`, fullPage: true });
await page.goto(BASE + '/');
await page.waitForSelector('.lead');
check('settings: tagline live on home page', (await page.textContent('.lead'))?.includes('E2E tagline check'));
await page.goto(BASE + '/admin/settings');
await page.waitForFunction(() => document.querySelector('#tagline')?.value === 'E2E tagline check');
await page.fill('#tagline', oldTagline);
await page.click('button:has-text("Save settings")');
await page.waitForSelector('.toast:has-text("Shop settings saved")');
check('settings: restored', (await (await fetch(BASE + '/api/site')).json()).tagline === oldTagline);

// Logout
await page.goto(BASE + '/admin');
await page.click('button:has-text("Log out")');
await page.waitForURL('**/admin/login');
check('logout works', true);

// ---------- Mobile ----------
const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const mp = await m.newPage();
watch(mp, 'mobile');
await mp.goto(BASE + '/');
await mp.waitForSelector('app-product-card');
await mp.screenshot({ path: `${OUT}/13-home-mobile.png`, fullPage: true });
await mp.click('.menu-btn');
check('mobile: menu opens', !!(await mp.waitForSelector('.open .nav', { timeout: 3000 }).catch(() => null)));
await mp.screenshot({ path: `${OUT}/14-mobile-menu.png` });
await mp.goto(BASE + '/shop/daisy-leather-clutch');
await mp.waitForSelector('h1');
await mp.screenshot({ path: `${OUT}/15-product-mobile.png`, fullPage: true });

const unexpected = consoleErrors.filter((e) => !e.includes('status of 401'));
const expected401 = consoleErrors.length - unexpected.length;
check('only the 2 expected 401s (session check + wrong password)', expected401 === 2, String(expected401));
check('no unexpected console errors', unexpected.length === 0, '\n  ' + unexpected.join('\n  '));
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
