import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env.js';

/** Throw this from a route to send a clean error message to the browser. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'Not found' });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Please check the highlighted fields.',
      fields: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, details: err.details });
    return;
  }
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request too large' });
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON' });
    return;
  }
  if (err?.code === 11000) {
    res.status(409).json({ error: 'That value is already in use', details: err.keyValue });
    return;
  }
  // Unexpected error: log it, but never leak internals to the browser in production.
  console.error('[error]', err);
  res.status(500).json({ error: 'Something went wrong', ...(env.isProd ? {} : { debug: String(err?.message ?? err) }) });
};
