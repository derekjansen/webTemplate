import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDb, disconnectDb } from './db/connect.js';
import { ensureDevAdmin, seedProducts } from './seed/seedData.js';

async function main() {
  await connectDb();

  if (!env.isProd) {
    // First run in development: fill the empty database with placeholder products and an admin login.
    await seedProducts({ onlyIfEmpty: true });
    await ensureDevAdmin();
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[server] Listening on http://localhost:${env.port} (${env.isProd ? 'production' : 'development'})`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[server] ${signal} received, shutting down...`);
    server.close();
    await disconnectDb().catch(() => undefined);
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});
