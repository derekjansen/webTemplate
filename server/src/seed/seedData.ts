import { env } from '../config/env.js';
import { ProductModel } from '../models/Product.js';
import { hashPassword, UserModel } from '../models/User.js';
import { PLACEHOLDER_PRODUCTS, imageUrlsFor } from './products.js';

export async function seedProducts({ onlyIfEmpty = false, reset = false } = {}) {
  if (reset) await ProductModel.deleteMany({});
  else if (onlyIfEmpty && (await ProductModel.countDocuments()) > 0) return;

  const docs = PLACEHOLDER_PRODUCTS.map((p) => ({
    name: p.name,
    slug: p.slug,
    category: p.category,
    description: p.description,
    price: p.price,
    stock: p.stock,
    sizes: p.sizes ?? [],
    featured: p.featured ?? false,
    active: true,
    images: imageUrlsFor(p.slug),
  }));
  await ProductModel.insertMany(docs);
  console.log(`[seed] Added ${docs.length} placeholder products`);
}

/** Development only: create an admin login from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD if no users exist. */
export async function ensureDevAdmin() {
  if ((await UserModel.countDocuments()) > 0) return;
  await UserModel.create({
    name: 'Shop Owner',
    email: env.seedAdmin.email,
    passwordHash: await hashPassword(env.seedAdmin.password),
    role: 'admin',
  });
  console.log(`[seed] Created dev admin login: ${env.seedAdmin.email} / ${env.seedAdmin.password}`);
}
