import { Router } from 'express';
import mongoose from 'mongoose';
import { HttpError } from '../middleware/errors.js';
import { orderLimiter } from '../middleware/rateLimits.js';
import { validateBody } from '../middleware/validate.js';
import { CATEGORIES, CATEGORY_SLUGS, ProductModel } from '../models/Product.js';
import { createOrderRequest } from '../services/orderService.js';
import { getShopSettings } from '../services/settings.js';
import { orderRequestSchema } from './schemas.js';

export const publicRouter = Router();

const PUBLIC_FIELDS = 'name slug category description price images stock sizes featured createdAt';

publicRouter.get('/site', async (_req, res) => {
  // Notification switches are dashboard-only.
  const { notifications: _notifications, ...shop } = await getShopSettings();
  res.json({ ...shop, categories: CATEGORIES });
});

publicRouter.get('/products', async (req, res) => {
  const filter: Record<string, unknown> = { active: true };
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  if (category) {
    if (!CATEGORY_SLUGS.includes(category)) throw new HttpError(400, 'Unknown category');
    filter.category = category;
  }
  if (req.query.featured === '1') filter.featured = true;
  const products = await ProductModel.find(filter).select(PUBLIC_FIELDS).sort({ featured: -1, createdAt: 1 }).lean();
  res.json(products);
});

publicRouter.get('/products/:slug', async (req, res) => {
  const slug = String(req.params.slug).toLowerCase();
  if (!/^[a-z0-9-]{1,140}$/.test(slug)) throw new HttpError(404, 'Product not found');
  const product = await ProductModel.findOne({ slug, active: true }).select(PUBLIC_FIELDS).lean();
  if (!product) throw new HttpError(404, 'Product not found');
  // "You might also like": others from the same category, in-stock first.
  const related = await ProductModel.find({ category: product.category, active: true, slug: mongoose.trusted({ $ne: slug }) })
    .select(PUBLIC_FIELDS)
    .sort({ stock: -1, featured: -1 })
    .limit(4)
    .lean();
  res.json({ product, related });
});

publicRouter.post('/orders', orderLimiter, validateBody(orderRequestSchema), async (req, res) => {
  const body = req.body as import('zod').infer<typeof orderRequestSchema>;
  if (body.website) {
    // Honeypot was filled: almost certainly a bot. Pretend it worked, store nothing.
    res.status(201).json({ orderNumber: 'SF-0000', bot: true });
    return;
  }
  const order = await createOrderRequest({ customer: body.customer, items: body.items, notes: body.notes });
  res.status(201).json({
    orderNumber: order.orderNumber,
    customer: { name: order.customer.name, email: order.customer.email },
    items: order.items.map((i) => ({ name: i.name, slug: i.slug, image: i.image, price: i.price, size: i.size, quantity: i.quantity })),
    total: order.total,
    createdAt: order.createdAt,
  });
});
