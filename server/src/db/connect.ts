import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { env } from '../config/env.js';

// Security: strip query selectors like {"$gt": ""} from filters built from user input (NoSQL injection).
mongoose.set('sanitizeFilter', true);
mongoose.set('strictQuery', true);

let memoryServer: { stop: () => Promise<boolean> } | null = null;

/**
 * Connects to MONGODB_URI if set. In development without a URI, starts a local MongoDB
 * (mongodb-memory-server) that keeps its data in server/.data/db between restarts.
 */
export async function connectDb(): Promise<void> {
  let uri = env.mongoUri;

  if (!uri) {
    if (env.isProd) throw new Error('MONGODB_URI is required in production');
    const dbPath = path.join(env.paths.data, 'db');
    fs.mkdirSync(dbPath, { recursive: true });
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    console.log('[db] No MONGODB_URI set, starting local dev MongoDB (first run downloads it, ~1 min)...');
    const server = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger', port: 27027 },
    });
    memoryServer = server;
    uri = server.getUri('shop');
  }

  await mongoose.connect(uri);
  console.log(`[db] Connected to ${env.mongoUri ? 'MongoDB' : 'local dev MongoDB'}`);
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}
