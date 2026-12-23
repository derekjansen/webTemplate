import { z } from 'zod';
import { CATEGORY_SLUGS } from '../models/Product.js';
import { ORDER_STATUSES } from '../models/Order.js';
import { DAYS } from '../config/shop.js';

/** Shared input schemas. Everything coming from a browser goes through one of these. */

export const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');

/** Plain text: trimmed, length limited, control characters removed. */
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ''));

export const orderRequestSchema = z
  .object({
    customer: z
      .object({
        name: text(100).pipe(z.string().min(2, 'Please enter your name')),
        email: z.string().trim().toLowerCase().max(254).pipe(z.email('Please enter a valid email')),
        phone: text(30)
          .refine((s) => s === '' || /^[0-9+()\-.\s]{7,30}$/.test(s), 'Please enter a valid phone number')
          .default(''),
      })
      .strict(),
    items: z
      .array(
        z
          .object({
            productId: objectId,
            size: text(20).default(''),
            quantity: z.number().int().min(1).max(20),
          })
          .strict(),
      )
      .min(1, 'Your cart is empty')
      .max(50),
    notes: text(1000).default(''),
    /** Honeypot: hidden field real people never fill in. Bots usually do. */
    website: z.string().max(200).optional(),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().max(254),
    password: z.string().min(1).max(200),
  })
  .strict();

const mediaPath = z
  .string()
  .max(300)
  .regex(/^\/media\/[a-zA-Z0-9/_.-]+$/, 'Images must be uploaded through the dashboard')
  .refine((s) => !s.includes('..'), 'Invalid image path');

// Product fields with no defaults. Defaults belong only on create: on a partial
// update an omitted field must stay omitted, or it would overwrite saved data.
const productFields = {
  name: text(120).pipe(z.string().min(2)),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(140)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes')
    .optional()
    .or(z.literal('')),
  category: z.enum(CATEGORY_SLUGS),
  description: text(5000),
  price: z.number().int('Price is in cents').min(0).max(10_000_00),
  images: z.array(mediaPath).max(12),
  stock: z.number().int().min(0).max(100_000),
  sizes: z.array(text(20).pipe(z.string().min(1))).max(12),
  featured: z.boolean(),
  active: z.boolean(),
};

export const productInputSchema = z
  .object({
    ...productFields,
    description: productFields.description.default(''),
    images: productFields.images.default([]),
    sizes: productFields.sizes.default([]),
    featured: productFields.featured.default(false),
    active: productFields.active.default(true),
  })
  .strict();

export const productPatchSchema = z.object(productFields).partial().strict();

export const statusChangeSchema = z
  .object({
    status: z.enum(ORDER_STATUSES),
    note: text(500).default(''),
  })
  .strict();

export const staffNotesSchema = z.object({ staffNotes: text(2000) }).strict();

// ---------- Shop settings ----------

/** "9:00 AM" style time, or null for closed. Empty string counts as null. */
const time = z
  .union([z.string().trim(), z.null()])
  .transform((v) => v || null)
  .pipe(
    z
      .string()
      .regex(/^(1[0-2]|[1-9]):[0-5]\d (AM|PM)$/, 'Use a time like 9:00 AM')
      .nullable(),
  );

/** Empty, or an http(s) link. Blocks javascript: and other schemes in links shown on the site. */
const optionalLink = text(300).refine((s) => s === '' || /^https?:\/\/[^\s<>"']+$/i.test(s), 'Must be a full link starting with https://');

const optionalEmail = text(200).pipe(z.union([z.literal(''), z.email('Enter a valid email')]));

export const shopSettingsSchema = z
  .object({
    name: text(80).pipe(z.string().min(2, 'Shop name is required')),
    tagline: text(160),
    about: text(2000),
    address: z
      .object({
        line1: text(120),
        line2: text(120),
        city: text(60),
        state: text(40),
        zip: text(20),
      })
      .strict(),
    phone: text(40),
    email: optionalEmail,
    social: z.object({ instagram: optionalLink, facebook: optionalLink }).strict(),
    hours: z
      .array(
        z
          .object({ day: z.enum(DAYS), open: time, close: time })
          .strict()
          .refine((h) => (h.open === null) === (h.close === null), 'Set both opening and closing times, or mark the day closed'),
      )
      .length(7)
      .refine((list) => list.every((h, i) => h.day === DAYS[i]), 'Hours must list Monday to Sunday in order'),
    pickupNote: text(500),
    paymentNote: text(500),
    notifications: z.object({ orderReady: z.boolean(), orderCancelled: z.boolean() }).strict(),
  })
  .strict();

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
}
