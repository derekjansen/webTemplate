import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

// Limits are relaxed in development so automated tests can run repeatedly.
const dev = !env.isProd;

const json = (message: string) => ({ error: message });

/** General API limit per IP. */
export const apiLimiter = rateLimit({
  windowMs: 60_000,
  limit: dev ? 5000 : 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: json('Too many requests, please slow down.'),
});

/** Login attempts: protects against password guessing. */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: dev ? 500 : 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: json('Too many login attempts. Try again in 15 minutes.'),
});

/** Order submissions: protects against spam orders. */
export const orderLimiter = rateLimit({
  windowMs: 60 * 60_000,
  limit: dev ? 500 : 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: json('Too many orders from this connection. Please call or email us.'),
});
