import fs from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import express, { type RequestHandler } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { apiLimiter } from './middleware/rateLimits.js';
import { sanitizeBody } from './middleware/validate.js';
import { adminRouter } from './routes/admin.js';
import { authRouter } from './routes/auth.js';
import { publicRouter } from './routes/public.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // Hosting providers put a proxy in front of the app; needed for correct client IPs in rate limiting.
  if (env.isProd) app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          // Angular adds component styles at runtime, which needs 'unsafe-inline' for styles (not scripts).
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
          frameAncestors: ["'none'"],
          objectSrc: ["'none'"],
          upgradeInsecureRequests: env.isProd ? [] : null,
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(compression());

  // ---- API ----
  const api = express.Router();
  api.use(apiLimiter);
  api.use(express.json({ limit: '100kb' }));
  api.use(cookieParser());
  api.use(sanitizeBody);
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  api.get('/health', (_req, res) => {
    res.json({ ok: true });
  });
  api.use('/auth', authRouter);
  api.use('/admin', adminRouter);
  api.use('/', publicRouter);
  api.use(notFound);
  app.use('/api', api);

  // ---- Product photos and uploads (local disk for now, see TODO.md) ----
  app.use(
    '/media',
    express.static(env.paths.media, { maxAge: env.isProd ? '7d' : 0, index: false, dotfiles: 'deny' }),
    notFound,
  );

  // ---- Built Angular app (production) ----
  const indexHtml = path.join(env.paths.client, 'index.html');
  if (fs.existsSync(indexHtml)) {
    app.use(express.static(env.paths.client, { index: false, maxAge: '1y', immutable: true }));
    // Any other GET that wants HTML is an Angular route: send index.html and let the router handle it.
    const spaFallback: RequestHandler = (req, res, next) => {
      if (req.method !== 'GET' || !req.accepts('html')) return next();
      res.set('Cache-Control', 'no-cache');
      res.sendFile(indexHtml);
    };
    app.use(spaFallback);
  } else if (!env.isProd) {
    app.get('/', (_req, res) => {
      res.type('text').send('API is running. In development open the Angular app at http://localhost:4200');
    });
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
