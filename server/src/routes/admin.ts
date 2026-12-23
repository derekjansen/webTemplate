import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { env } from '../config/env.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { validateBody } from '../middleware/validate.js';
import { ORDER_STATUSES, OrderModel, type OrderStatus } from '../models/Order.js';
import { ProductModel } from '../models/Product.js';
import { changeOrderStatus } from '../services/orderService.js';
import { getShopSettings, saveShopSettings } from '../services/settings.js';
import {
  objectId,
  productInputSchema,
  productPatchSchema,
  shopSettingsSchema,
  slugify,
  staffNotesSchema,
  statusChangeSchema,
} from './schemas.js';

/** Everything under /api/admin requires a logged in staff member. */
export const adminRouter = Router();
adminRouter.use(requireAuth);

function idParam(raw: unknown): string {
  const parsed = objectId.safeParse(raw);
  if (!parsed.success) throw new HttpError(404, 'Not found');
  return parsed.data;
}

// ---------- Dashboard ----------

adminRouter.get('/summary', async (_req, res) => {
  const counts = await OrderModel.aggregate<{ _id: OrderStatus; count: number }>([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const byStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const c of counts) byStatus[c._id] = c.count;
  const lowStock = await ProductModel.find({ active: true, stock: mongoose.trusted({ $lte: 2 }) })
    .select('name slug stock')
    .sort({ stock: 1 })
    .limit(10)
    .lean();
  res.json({ byStatus, lowStock });
});

// ---------- Orders ----------

adminRouter.get('/orders', async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const filter: Record<string, unknown> = {};
  if (status === 'open') filter.status = mongoose.trusted({ $in: ['new', 'in_progress', 'ready'] });
  else if (status) {
    if (!(ORDER_STATUSES as readonly string[]).includes(status)) throw new HttpError(400, 'Unknown status');
    filter.status = status;
  }
  const orders = await OrderModel.find(filter)
    .select('orderNumber customer items.quantity total status createdAt')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();
  res.json(orders);
});

adminRouter.get('/orders/:id', async (req, res) => {
  const order = await OrderModel.findById(idParam(req.params.id)).lean();
  if (!order) throw new HttpError(404, 'Order not found');
  res.json(order);
});

adminRouter.patch('/orders/:id/status', validateBody(statusChangeSchema), async (req, res) => {
  const { status, note } = req.body as { status: OrderStatus; note: string };
  const order = await changeOrderStatus(idParam(req.params.id), status, req.user!.name, note);
  res.json(order.toObject());
});

adminRouter.patch('/orders/:id/notes', validateBody(staffNotesSchema), async (req, res) => {
  const order = await OrderModel.findByIdAndUpdate(
    idParam(req.params.id),
    { staffNotes: req.body.staffNotes },
    { returnDocument: 'after' },
  ).lean();
  if (!order) throw new HttpError(404, 'Order not found');
  res.json(order);
});

// ---------- Products ----------

adminRouter.get('/products', async (_req, res) => {
  res.json(await ProductModel.find().sort({ category: 1, name: 1 }).lean());
});

adminRouter.get('/products/:id', async (req, res) => {
  const product = await ProductModel.findById(idParam(req.params.id)).lean();
  if (!product) throw new HttpError(404, 'Product not found');
  res.json(product);
});

adminRouter.post('/products', validateBody(productInputSchema), async (req, res) => {
  const data = req.body;
  data.slug = data.slug || slugify(data.name);
  const product = await ProductModel.create(data);
  res.status(201).json(product.toObject());
});

adminRouter.patch('/products/:id', validateBody(productPatchSchema), async (req, res) => {
  const data = req.body;
  if (data.slug === '') delete data.slug;
  const product = await ProductModel.findByIdAndUpdate(idParam(req.params.id), data, {
    returnDocument: 'after',
    runValidators: true,
  }).lean();
  if (!product) throw new HttpError(404, 'Product not found');
  res.json(product);
});

// Only the owner/admin can permanently delete. Employees can hide a product (active = false).
adminRouter.delete('/products/:id', requireRole('admin'), async (req, res) => {
  const r = await ProductModel.deleteOne({ _id: idParam(req.params.id) });
  if (r.deletedCount === 0) throw new HttpError(404, 'Product not found');
  res.status(204).end();
});

// ---------- Image uploads (stored locally in server/media/uploads for now) ----------

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

fs.mkdirSync(env.paths.uploads, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: env.paths.uploads,
    // Never trust the uploaded file name: generate our own.
    filename: (_req, file, cb) => cb(null, `${crypto.randomBytes(12).toString('hex')}${ALLOWED_IMAGE_TYPES[file.mimetype]}`),
  }),
  limits: { fileSize: 8 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    // SVG is intentionally not allowed (it can contain scripts).
    if (ALLOWED_IMAGE_TYPES[file.mimetype]) cb(null, true);
    else cb(new HttpError(400, 'Only JPG, PNG, WebP or AVIF images are allowed'));
  },
});

adminRouter.post('/uploads', upload.array('images', 10), (req, res) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (files.length === 0) throw new HttpError(400, 'No images received');
  res.status(201).json({ urls: files.map((f) => `/media/uploads/${path.basename(f.filename)}`) });
});

// ---------- Shop settings (name, address, hours, notes, notification switches) ----------

adminRouter.get('/settings', async (_req, res) => {
  res.json(await getShopSettings());
});

/** Owner/admin only. The whole settings object is sent and replaced each time. */
adminRouter.put('/settings', requireRole('admin'), validateBody(shopSettingsSchema), async (req, res) => {
  res.json(await saveShopSettings(req.body, req.user!.email));
});
