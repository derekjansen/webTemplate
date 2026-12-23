import { env } from '../config/env.js';
import { formatAddress, formatHours, type ShopSettings } from '../config/shop.js';

/** Escape anything a customer typed before putting it in an email (prevents HTML injection). */
export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

interface OrderLike {
  orderNumber: string;
  customer: { name: string; email: string; phone?: string | null };
  items: { name: string; size?: string | null; quantity: number; price: number }[];
  subtotal: number;
  total: number;
  customerNotes?: string | null;
  _id: unknown;
}

const BLUE = '#1f3f6b';

function layout(shop: ShopSettings, title: string, body: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f6f1e7;font-family:Helvetica,Arial,sans-serif;color:#1d2433">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border-radius:14px;overflow:hidden">
<tr><td style="background:${BLUE};color:#fff;padding:22px 28px;font-size:20px;font-weight:bold">${esc(shop.name)}</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-size:22px;color:${BLUE}">${esc(title)}</h1>
${body}
</td></tr>
<tr><td style="padding:18px 28px;background:#f0ece3;font-size:12px;color:#5b6474">
${esc([shop.name, formatAddress(shop), shop.phone].filter(Boolean).join(' · '))}
</td></tr></table></td></tr></table></body></html>`;
}

function itemsTable(order: OrderLike, totalLabel = 'Total (due at pick-up)'): string {
  const rows = order.items
    .map(
      (i) => `<tr>
<td style="padding:8px 0;border-bottom:1px solid #eee">${esc(i.name)}${i.size ? ` <span style="color:#5b6474">(Size ${esc(i.size)})</span>` : ''}</td>
<td style="padding:8px 0;border-bottom:1px solid #eee;text-align:center">${i.quantity}</td>
<td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right">${money(i.price * i.quantity)}</td></tr>`,
    )
    .join('');
  return `<table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;margin:12px 0">
<tr style="color:#5b6474;font-size:12px;text-transform:uppercase"><td>Item</td><td style="text-align:center">Qty</td><td style="text-align:right">Price</td></tr>
${rows}
<tr><td colspan="2" style="padding:12px 0;font-weight:bold">${esc(totalLabel)}</td><td style="padding:12px 0;text-align:right;font-weight:bold">${money(order.total)}</td></tr>
</table>`;
}

function itemsText(order: OrderLike): string {
  return order.items
    .map((i) => `- ${i.quantity} x ${i.name}${i.size ? ` (Size ${i.size})` : ''}  ${money(i.price * i.quantity)}`)
    .join('\n');
}

/** "Questions? ..." closing line; skips the phone number if none is set. */
function questionsLine(shop: ShopSettings): string {
  return shop.phone ? `Questions? Reply to this email or call ${shop.phone}.` : 'Questions? Just reply to this email.';
}

export function customerConfirmationEmail(order: OrderLike, shop: ShopSettings) {
  const subject = `We got your order request ${order.orderNumber}`;
  const html = layout(
    shop,
    `Thanks, ${order.customer.name.split(' ')[0]}!`,
    `<p style="line-height:1.5">We received your order request <strong>${esc(order.orderNumber)}</strong>. ${esc(shop.paymentNote)}</p>
${itemsTable(order)}
<p style="line-height:1.5;background:#eef3fa;padding:14px;border-radius:10px"><strong>Pick-up:</strong> ${esc(formatAddress(shop))}<br>${esc(shop.pickupNote)}</p>
<p style="line-height:1.5">${esc(questionsLine(shop))}</p>`,
  );
  const text = `Thanks for your order request ${order.orderNumber}!\n\n${shop.paymentNote}\n\n${itemsText(order)}\nTotal (due at pick-up): ${money(order.total)}\n\nPick-up: ${formatAddress(shop)}\n${shop.pickupNote}\n\n${questionsLine(shop)}`;
  return { subject, html, text };
}

export function ownerAlertEmail(order: OrderLike, shop: ShopSettings) {
  const link = `${env.publicUrl}/admin/orders/${order._id}`;
  const subject = `New order ${order.orderNumber} — ${money(order.total)} from ${order.customer.name}`;
  const html = layout(
    shop,
    `New order request ${order.orderNumber}`,
    `<p style="line-height:1.6"><strong>${esc(order.customer.name)}</strong><br>
<a href="mailto:${esc(order.customer.email)}">${esc(order.customer.email)}</a><br>${esc(order.customer.phone || 'No phone given')}</p>
${order.customerNotes ? `<p style="background:#fff7e6;padding:12px;border-radius:10px"><strong>Customer note:</strong> ${esc(order.customerNotes)}</p>` : ''}
${itemsTable(order)}
<p><a href="${esc(link)}" style="display:inline-block;background:${BLUE};color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none">Open in dashboard</a></p>`,
  );
  const text = `New order request ${order.orderNumber}\n\n${order.customer.name}\n${order.customer.email}\n${order.customer.phone || ''}\n\n${order.customerNotes ? `Note: ${order.customerNotes}\n\n` : ''}${itemsText(order)}\nTotal: ${money(order.total)}\n\n${link}`;
  return { subject, html, text };
}

const firstName = (order: OrderLike) => order.customer.name.split(' ')[0];

/** Sent when staff mark an order "Ready for pick-up" (if turned on in Shop settings). */
export function orderReadyEmail(order: OrderLike, shop: ShopSettings) {
  const subject = `Your order ${order.orderNumber} is ready for pick-up`;
  const hours = formatHours(shop);
  const html = layout(
    shop,
    `Good news, ${firstName(order)}!`,
    `<p style="line-height:1.5">Your order <strong>${esc(order.orderNumber)}</strong> is ready and waiting for you.</p>
${itemsTable(order)}
<p style="line-height:1.5;background:#eef3fa;padding:14px;border-radius:10px"><strong>Pick up at:</strong> ${esc(formatAddress(shop))}<br><br>
<strong>Hours</strong><br>${hours.map(esc).join('<br>')}</p>
<p style="line-height:1.5">${esc(questionsLine(shop))}</p>`,
  );
  const text = `Your order ${order.orderNumber} is ready for pick-up!\n\n${itemsText(order)}\nTotal (due at pick-up): ${money(order.total)}\n\nPick up at: ${formatAddress(shop)}\n\nHours\n${hours.join('\n')}\n\n${questionsLine(shop)}`;
  return { subject, html, text };
}

/** Sent when staff cancel an order (if turned on in Shop settings). Staff notes are never included. */
export function orderCancelledEmail(order: OrderLike, shop: ShopSettings) {
  const subject = `Your order ${order.orderNumber} has been cancelled`;
  const html = layout(
    shop,
    `Order ${order.orderNumber} cancelled`,
    `<p style="line-height:1.5">Hi ${esc(firstName(order))}, your order request <strong>${esc(order.orderNumber)}</strong> has been cancelled. No payment was taken.</p>
${itemsTable(order, 'Order total')}
<p style="line-height:1.5">If this is a surprise or you'd like to re-order, we're happy to help. ${esc(questionsLine(shop))}</p>`,
  );
  const text = `Hi ${firstName(order)}, your order request ${order.orderNumber} has been cancelled. No payment was taken.\n\n${itemsText(order)}\n\nIf this is a surprise or you'd like to re-order, we're happy to help. ${questionsLine(shop)}`;
  return { subject, html, text };
}
