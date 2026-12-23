// API smoke test. Start the server first (npm run dev), then: npm run test:api
// NOTE: creates real orders and products in the dev database (it cleans up the products).
import fs from 'node:fs';
const BASE = process.argv[2] || 'http://localhost:3000';
let pass = 0, fail = 0;
const check = (name, cond, extra = '') => {
  if (cond) { pass++; console.log(`PASS ${name}`); } else { fail++; console.log(`FAIL ${name} ${extra}`); }
};
async function call(method, path, body, cookie) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) },
    body: body ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, data, headers: res.headers };
}

const site = await call('GET', '/api/site');
check('GET /api/site', site.status === 200 && site.data.name && site.data.categories.length === 4);
check('site info hides notification switches', site.data.notifications === undefined);

const all = await call('GET', '/api/products');
check('GET /api/products returns 30', all.status === 200 && all.data.length === 30, `got ${all.data?.length}`);
const orn = await call('GET', '/api/products?category=ornaments');
check('category filter', orn.data.every((p) => p.category === 'ornaments') && orn.data.length === 7);
check('bad category -> 400', (await call('GET', '/api/products?category=$gt')).status === 400);
const feat = await call('GET', '/api/products?featured=1');
check('featured filter', feat.data.length > 0 && feat.data.every((p) => p.featured));

const tee = all.data.find((p) => p.slug === 'fern-frond-tee');
const detail = await call('GET', '/api/products/fern-frond-tee');
check('product detail + related', detail.status === 200 && detail.data.related.length > 0 && !detail.data.related.some((r) => r.slug === 'fern-frond-tee'));
check('unknown product -> 404', (await call('GET', '/api/products/nope')).status === 404);
check('helmet CSP header', !!site.headers.get('content-security-policy'));
check('image served', (await fetch(BASE + '/media/products/fern-frond-tee-1.svg')).status === 200);
check('path traversal blocked', (await fetch(BASE + '/media/..%2F.env')).status === 404);

// --- Orders ---
const keychain = all.data.find((p) => p.slug === 'leaf-leather-keychain');
const goodOrder = {
  customer: { name: 'Test <b>Customer</b>', email: 'Test@Example.com', phone: '555-123-4567' },
  items: [
    { productId: tee._id, size: 'M', quantity: 2 },
    { productId: keychain._id, size: '', quantity: 1 },
  ],
  notes: 'Please gift wrap <script>alert(1)</script>',
};
const o1 = await call('POST', '/api/orders', goodOrder);
check('create order 201', o1.status === 201 && /^SF-\d+$/.test(o1.data.orderNumber), JSON.stringify(o1.data));
check('server computed total', o1.data.total === tee.price * 2 + keychain.price, `${o1.data.total}`);
const teeAfter = (await call('GET', '/api/products/fern-frond-tee')).data.product;
check('stock decremented', teeAfter.stock === tee.stock - 2, `${tee.stock} -> ${teeAfter.stock}`);

check('missing size -> 400', (await call('POST', '/api/orders', { ...goodOrder, items: [{ productId: tee._id, size: '', quantity: 1 }] })).status === 400);
check('invalid email -> 400', (await call('POST', '/api/orders', { ...goodOrder, customer: { ...goodOrder.customer, email: 'nope' } })).status === 400);
check('price injection field rejected', (await call('POST', '/api/orders', { ...goodOrder, items: [{ productId: tee._id, size: 'M', quantity: 1, price: 1 }] })).status === 400);
check('NoSQL operator in productId rejected', (await call('POST', '/api/orders', { ...goodOrder, items: [{ productId: { $ne: null }, size: 'M', quantity: 1 }] })).status === 400);
check('qty > 20 rejected', (await call('POST', '/api/orders', { ...goodOrder, items: [{ productId: tee._id, size: 'M', quantity: 99 }] })).status === 400);
check('empty cart rejected', (await call('POST', '/api/orders', { ...goodOrder, items: [] })).status === 400);
check('malformed JSON -> 400', (await call('POST', '/api/orders', '{bad json')).status === 400);
const soldOut = all.data.find((p) => p.stock === 0);
const so = await call('POST', '/api/orders', { ...goodOrder, items: [{ productId: soldOut._id, size: soldOut.sizes[0] ?? '', quantity: 1 }] });
check('sold out -> 409', so.status === 409, JSON.stringify(so.data));
const lowStock = all.data.find((p) => p.slug === 'leaf-leather-clutch'); // stock 1
const oversell = await call('POST', '/api/orders', { ...goodOrder, items: [{ productId: keychain._id, size: '', quantity: 1 }, { productId: lowStock._id, size: '', quantity: 2 }] });
const keyAfter = (await call('GET', '/api/products/leaf-leather-keychain')).data.product;
check('oversell -> 409 and earlier reservation rolled back', oversell.status === 409 && keyAfter.stock === keychain.stock - 1, `${oversell.status} key ${keychain.stock}->${keyAfter.stock}`);
const bot = await call('POST', '/api/orders', { ...goodOrder, website: 'http://spam' });
check('honeypot: fake success, nothing stored', bot.status === 201 && bot.data.bot === true);

// --- Auth ---
check('admin without login -> 401', (await call('GET', '/api/admin/orders')).status === 401);
check('wrong password -> 401', (await call('POST', '/api/auth/login', { email: 'admin@example.com', password: 'wrong' })).status === 401);
check('login NoSQL injection -> 400', (await call('POST', '/api/auth/login', { email: { $gt: '' }, password: { $gt: '' } })).status === 400);
const login = await call('POST', '/api/auth/login', { email: 'admin@example.com', password: 'changeme123' });
const setCookie = login.headers.get('set-cookie') || '';
check('login ok + httpOnly strict cookie', login.status === 200 && /HttpOnly/i.test(setCookie) && /SameSite=Strict/i.test(setCookie), setCookie);
const cookie = setCookie.split(';')[0];
check('GET /me', (await call('GET', '/api/auth/me', null, cookie)).data?.role === 'admin');
check('forged cookie -> 401', (await call('GET', '/api/admin/orders', null, 'sf_session=abc.def.ghi')).status === 401);

const summary = await call('GET', '/api/admin/summary', null, cookie);
check('summary counts', summary.status === 200 && summary.data.byStatus.new >= 1, JSON.stringify(summary.data?.byStatus));
const orders = await call('GET', '/api/admin/orders?status=new', null, cookie);
check('orders list', orders.status === 200 && orders.data.length >= 1);
const orderId = orders.data.find((o) => o.orderNumber === o1.data.orderNumber)._id;
const full = await call('GET', `/api/admin/orders/${orderId}`, null, cookie);
check('order detail stores raw text (escaped only on output)', full.data.customer.name === 'Test <b>Customer</b>' && full.data.customer.email === 'test@example.com');
check('bad id -> 404', (await call('GET', '/api/admin/orders/notanid', null, cookie)).status === 404);

check('new -> completed blocked', (await call('PATCH', `/api/admin/orders/${orderId}/status`, { status: 'completed' }, cookie)).status === 400);
check('new -> in_progress', (await call('PATCH', `/api/admin/orders/${orderId}/status`, { status: 'in_progress' }, cookie)).data?.status === 'in_progress');
const cancel = await call('PATCH', `/api/admin/orders/${orderId}/status`, { status: 'cancelled', note: 'test' }, cookie);
const teeRestored = (await call('GET', '/api/products/fern-frond-tee')).data.product;
check('cancel restores stock', cancel.data?.status === 'cancelled' && teeRestored.stock === tee.stock, `${teeRestored.stock}`);
check('cancelled is final', (await call('PATCH', `/api/admin/orders/${orderId}/status`, { status: 'new' }, cookie)).status === 400);
check('staff notes', (await call('PATCH', `/api/admin/orders/${orderId}/notes`, { staffNotes: 'called customer' }, cookie)).data?.staffNotes === 'called customer');

// --- Products admin ---
const created = await call('POST', '/api/admin/products', { name: 'Test Product', category: 'home', price: 1234, stock: 3, images: ['/media/products/fern-frond-tee-1.svg'], description: 'Keep me', sizes: ['S', 'M'], featured: true }, cookie);
check('create product (auto slug)', created.status === 201 && created.data.slug === 'test-product', JSON.stringify(created.data));
check('external image url rejected', (await call('POST', '/api/admin/products', { name: 'X1', category: 'home', price: 1, stock: 1, images: ['https://evil.com/x.png'] }, cookie)).status === 400);
check('duplicate slug -> 409', (await call('POST', '/api/admin/products', { name: 'Test Product', category: 'home', price: 1, stock: 1 }, cookie)).status === 409);
const patched = await call('PATCH', `/api/admin/products/${created.data._id}`, { active: false, stock: 9 }, cookie);
check('patch product', patched.data?.active === false && patched.data.stock === 9);
check('inactive hidden from shop', (await call('GET', '/api/products/test-product')).status === 404);
// Regression: a stock-only update must not reset images, description, sizes, featured or active to defaults.
const stockOnly = (await call('PATCH', `/api/admin/products/${created.data._id}`, { stock: 4 }, cookie)).data;
check('stock-only patch keeps other fields', stockOnly?.stock === 4 && stockOnly.images.length === 1 && stockOnly.description === 'Keep me' && stockOnly.sizes.length === 2 && stockOnly.featured === true && stockOnly.active === false, JSON.stringify(stockOnly));
const form = new FormData();
form.append('images', new Blob(['<svg onload=alert(1)></svg>'], { type: 'image/svg+xml' }), 'x.svg');
const up = await fetch(BASE + '/api/admin/uploads', { method: 'POST', body: form, headers: { cookie } });
check('svg upload rejected', up.status === 400, `${up.status}`);
const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));
const form2 = new FormData();
form2.append('images', new Blob([png], { type: 'image/png' }), '../../evil name.png');
const up2 = await fetch(BASE + '/api/admin/uploads', { method: 'POST', body: form2, headers: { cookie } });
const up2d = await up2.json();
check('png upload ok, safe name', up2.status === 201 && /^\/media\/uploads\/[a-f0-9]{24}\.png$/.test(up2d.urls[0]), JSON.stringify(up2d));
check('uploaded file served', (await fetch(BASE + up2d.urls[0])).status === 200);
check('delete product', (await call('DELETE', `/api/admin/products/${created.data._id}`, null, cookie)).status === 204);
// --- Shop settings + optional status emails ---
const outboxDir = new URL('../server/.data/outbox/', import.meta.url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Newest outbox email to this address that mentions the text, or null. */
async function findEmail(to, text) {
  await sleep(800); // emails are sent after the response
  const files = fs.readdirSync(outboxDir).filter((n) => n.endsWith(`_${to}.html`)).sort().reverse().slice(0, 5);
  return files.map((n) => fs.readFileSync(new URL(n, outboxDir), 'utf8')).find((html) => html.includes(text)) ?? null;
}

const original = (await call('GET', '/api/admin/settings', null, cookie)).data;
check('GET settings', original?.name && original.hours?.length === 7 && typeof original.notifications?.orderReady === 'boolean');
check('settings PUT needs login', (await call('PUT', '/api/admin/settings', original)).status === 401);
check('settings: javascript: link rejected', (await call('PUT', '/api/admin/settings', { ...original, social: { ...original.social, instagram: 'javascript:alert(1)' } }, cookie)).status === 400);
check('settings: bad time rejected', (await call('PUT', '/api/admin/settings', { ...original, hours: original.hours.map((h, i) => (i === 1 ? { ...h, open: '25:00' } : h)) }, cookie)).status === 400);
check('settings: half-closed day rejected', (await call('PUT', '/api/admin/settings', { ...original, hours: original.hours.map((h, i) => (i === 1 ? { ...h, close: null } : h)) }, cookie)).status === 400);
check('settings: unknown field rejected', (await call('PUT', '/api/admin/settings', { ...original, isAdmin: true }, cookie)).status === 400);

const changed = { ...original, name: 'Test Shop Name', phone: '', notifications: { orderReady: false, orderCancelled: true } };
const saved = await call('PUT', '/api/admin/settings', changed, cookie);
check('settings saved', saved.status === 200 && saved.data.name === 'Test Shop Name');
check('public site shows new name', (await call('GET', '/api/site')).data.name === 'Test Shop Name');

// Ready email switched OFF: no email, history says so.
const o2 = await call('POST', '/api/orders', { ...goodOrder, items: [{ productId: tee._id, size: 'S', quantity: 1 }] });
const o2Id = (await call('GET', '/api/admin/orders?status=new', null, cookie)).data.find((o) => o.orderNumber === o2.data.orderNumber)._id;
const ready1 = await call('PATCH', `/api/admin/orders/${o2Id}/status`, { status: 'ready' }, cookie);
check('ready with email off: not emailed', ready1.data?.statusHistory.at(-1).customerEmailed === false);
check('ready with email off: nothing in outbox', (await findEmail('test@example.com', `${o2.data.orderNumber} is ready`)) === null);
// Cancel email still ON.
const cancel2 = await call('PATCH', `/api/admin/orders/${o2Id}/status`, { status: 'cancelled', note: 'secret staff note' }, cookie);
check('cancel with email on: emailed', cancel2.data?.statusHistory.at(-1).customerEmailed === true);
const cancelMail = await findEmail('test@example.com', `${o2.data.orderNumber} cancelled`);
check('cancel email sent, uses new shop name, no staff note', !!cancelMail && cancelMail.includes('Test Shop Name') && !cancelMail.includes('secret staff note'));

// Ready email switched ON.
await call('PUT', '/api/admin/settings', { ...changed, notifications: { orderReady: true, orderCancelled: true } }, cookie);
const o3 = await call('POST', '/api/orders', { ...goodOrder, items: [{ productId: tee._id, size: 'S', quantity: 1 }] });
const o3Id = (await call('GET', '/api/admin/orders?status=new', null, cookie)).data.find((o) => o.orderNumber === o3.data.orderNumber)._id;
const ready2 = await call('PATCH', `/api/admin/orders/${o3Id}/status`, { status: 'ready' }, cookie);
check('ready with email on: emailed', ready2.data?.statusHistory.at(-1).customerEmailed === true);
const readyMail = await findEmail('test@example.com', `${o3.data.orderNumber} is ready`);
check('ready email has hours, escapes customer name', !!readyMail && readyMail.includes('Tuesday') && !readyMail.includes('<b>Customer'));
await call('PATCH', `/api/admin/orders/${o3Id}/status`, { status: 'cancelled' }, cookie); // put the stock back

check('settings restored', (await call('PUT', '/api/admin/settings', original, cookie)).data?.name === original.name);
check('logout', (await call('POST', '/api/auth/logout', null, cookie)).status === 204);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
