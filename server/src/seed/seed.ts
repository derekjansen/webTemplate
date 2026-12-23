/**
 * npm run seed         -> adds placeholder products if the database has none
 * npm run seed:reset   -> deletes ALL products and re-adds the placeholders (orders are kept)
 */
import { connectDb, disconnectDb } from '../db/connect.js';
import { ensureDevAdmin, seedProducts } from './seedData.js';
import { env } from '../config/env.js';

const reset = process.argv.includes('--reset');

await connectDb();
await seedProducts({ reset, onlyIfEmpty: !reset });
if (!env.isProd) await ensureDevAdmin();
await disconnectDb();
console.log('[seed] Done');
