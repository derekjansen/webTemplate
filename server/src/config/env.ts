import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

/** Absolute path of the server/ folder (works from src/ with tsx and from dist/ after build). */
export const SERVER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

dotenv.config({ path: path.join(SERVER_ROOT, '.env'), quiet: true });

const isProd = process.env.NODE_ENV === 'production';

function list(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

const jwtSecret = process.env.JWT_SECRET?.trim();
if (isProd && (!jwtSecret || jwtSecret.length < 32)) {
  throw new Error('JWT_SECRET must be set to a long random value (32+ chars) in production.');
}
if (isProd && !process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI must be set in production.');
}

export const env = {
  isProd,
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI?.trim() || '',
  jwtSecret: jwtSecret || 'dev-only-secret-do-not-use-in-production-0123456789',
  publicUrl: (process.env.PUBLIC_URL || 'http://localhost:4200').replace(/\/$/, ''),
  smtp: {
    host: process.env.SMTP_HOST?.trim() || '',
    port: Number(process.env.SMTP_PORT) || 465,
    secure: (process.env.SMTP_SECURE ?? 'true') !== 'false',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
  emailFrom: process.env.EMAIL_FROM || 'Shop <orders@example.com>',
  orderAlertEmails: list(process.env.ORDER_ALERT_EMAILS),
  seedAdmin: {
    email: process.env.SEED_ADMIN_EMAIL || 'admin@example.com',
    password: process.env.SEED_ADMIN_PASSWORD || 'changeme123',
  },
  paths: {
    data: path.join(SERVER_ROOT, '.data'),
    media: path.join(SERVER_ROOT, 'media'),
    uploads: path.join(SERVER_ROOT, 'media', 'uploads'),
    client: path.resolve(SERVER_ROOT, '..', 'client', 'dist', 'client', 'browser'),
  },
} as const;
