import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { HttpError } from '../middleware/errors.js';
import { OrderModel, nextOrderNumber, STATUS_TRANSITIONS, type OrderStatus } from '../models/Order.js';
import { ProductModel } from '../models/Product.js';
import { sendMail } from './email.js';
import { customerConfirmationEmail, orderCancelledEmail, orderReadyEmail, ownerAlertEmail } from './emailTemplates.js';
import { getShopSettings } from './settings.js';

export interface OrderRequestInput {
  customer: { name: string; email: string; phone: string };
  items: { productId: string; size: string; quantity: number }[];
  notes: string;
}

/**
 * Creates an order request. Prices and names always come from the database, never from the
 * browser, so a customer can't change what they pay. Stock is reserved atomically.
 */
export async function createOrderRequest(input: OrderRequestInput) {
  // Merge duplicate lines (same product + size)
  const merged = new Map<string, { productId: string; size: string; quantity: number }>();
  for (const line of input.items) {
    const key = `${line.productId}|${line.size}`;
    const existing = merged.get(key);
    if (existing) existing.quantity += line.quantity;
    else merged.set(key, { ...line });
  }
  const lines = [...merged.values()];

  const ids = [...new Set(lines.map((l) => l.productId))];
  const products = await ProductModel.find({ _id: mongoose.trusted({ $in: ids }), active: true }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const qtyByProduct = new Map<string, number>();
  for (const line of lines) {
    const p = byId.get(line.productId);
    if (!p) throw new HttpError(409, 'One of the items in your cart is no longer available.', { productId: line.productId });
    if (p.sizes.length > 0 && !p.sizes.includes(line.size)) {
      throw new HttpError(400, `Please choose a size for ${p.name}.`, { productId: line.productId });
    }
    if (p.sizes.length === 0) line.size = '';
    qtyByProduct.set(line.productId, (qtyByProduct.get(line.productId) ?? 0) + line.quantity);
  }

  // Reserve stock. Each update only succeeds if enough stock remains at that moment.
  const reserved: [string, number][] = [];
  const release = () =>
    Promise.all(reserved.map(([id, qty]) => ProductModel.updateOne({ _id: id }, { $inc: { stock: qty } })));
  for (const [id, qty] of qtyByProduct) {
    const r = await ProductModel.updateOne(
      { _id: id, active: true, stock: mongoose.trusted({ $gte: qty }) },
      { $inc: { stock: -qty } },
    );
    if (r.modifiedCount !== 1) {
      await release();
      const p = byId.get(id)!;
      const fresh = await ProductModel.findById(id).lean();
      throw new HttpError(
        409,
        fresh && fresh.stock > 0
          ? `Only ${fresh.stock} of ${p.name} left. Please update your cart.`
          : `${p.name} just sold out. Please remove it from your cart.`,
        { productId: id, available: fresh?.stock ?? 0 },
      );
    }
    reserved.push([id, qty]);
  }

  try {
    const items = lines.map((l) => {
      const p = byId.get(l.productId)!;
      return {
        product: p._id,
        name: p.name,
        slug: p.slug,
        image: p.images[0] ?? '',
        price: p.price,
        size: l.size,
        quantity: l.quantity,
      };
    });
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const order = await OrderModel.create({
      orderNumber: await nextOrderNumber(),
      customer: input.customer,
      items,
      subtotal,
      total: subtotal, // TODO: tax + shipping
      customerNotes: input.notes,
      status: 'new',
      statusHistory: [{ status: 'new', by: 'customer' }],
    });

    // Emails go out in the background: a mail problem should never lose an order.
    sendOrderEmails(order.toObject()).catch((e) => console.error('[email] failed to send order emails', e));
    return order;
  } catch (err) {
    await release();
    throw err;
  }
}

async function sendOrderEmails(order: Parameters<typeof customerConfirmationEmail>[0]) {
  const shop = await getShopSettings();
  const toCustomer = customerConfirmationEmail(order, shop);
  const toOwner = ownerAlertEmail(order, shop);
  const results = await Promise.allSettled([
    sendMail({ to: order.customer.email, ...toCustomer }),
    sendMail({ to: env.orderAlertEmails, replyTo: order.customer.email, ...toOwner }),
  ]);
  for (const r of results) if (r.status === 'rejected') console.error('[email] failed to send order email', r.reason);
}

export async function changeOrderStatus(orderId: string, status: OrderStatus, by: string, note = '') {
  const order = await OrderModel.findById(orderId);
  if (!order) throw new HttpError(404, 'Order not found');
  const current = order.status as OrderStatus;
  if (current === status) return order;
  if (!STATUS_TRANSITIONS[current].includes(status)) {
    throw new HttpError(400, `Can't move an order from "${current}" to "${status}".`);
  }
  if (status === 'cancelled') {
    // Put the reserved items back in stock.
    await Promise.all(
      order.items.map((i) => ProductModel.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } })),
    );
  }
  // Optional customer email, switched on or off by the owner in Shop settings.
  const shop = await getShopSettings();
  const template =
    status === 'ready' && shop.notifications.orderReady
      ? orderReadyEmail
      : status === 'cancelled' && shop.notifications.orderCancelled
        ? orderCancelledEmail
        : null;

  order.status = status;
  order.statusHistory.push({ status, by, note, at: new Date(), customerEmailed: Boolean(template) });
  await order.save();

  if (template) {
    const mail = template(order.toObject(), shop);
    sendMail({ to: order.customer.email, ...mail }).catch((e) => console.error('[email] failed to send status email', e));
  }
  return order;
}
