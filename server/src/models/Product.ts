import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';

export const CATEGORIES = [
  { slug: 'clothing', name: 'Clothing' },
  { slug: 'bags', name: 'Leather & Bags' },
  { slug: 'ornaments', name: 'Ornaments' },
  { slug: 'home', name: 'Home & Paper' },
] as const;
export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [string, ...string[]];

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 140 },
    category: { type: String, required: true, enum: CATEGORY_SLUGS, index: true },
    description: { type: String, default: '', maxlength: 5000 },
    /** Price in cents to avoid floating point errors. */
    price: { type: Number, required: true, min: 0 },
    images: { type: [String], default: [] },
    /** Units on hand. Decremented when an order request is placed, restored if cancelled. */
    stock: { type: Number, required: true, min: 0, default: 0 },
    /** Optional size choices, e.g. ["S","M","L"]. Empty = no size picker. */
    sizes: { type: [String], default: [] },
    featured: { type: Boolean, default: false },
    /** Inactive products are hidden from the public shop. */
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export type Product = InferSchemaType<typeof productSchema>;
export type ProductDoc = HydratedDocument<Product>;
export const ProductModel = model('Product', productSchema);
