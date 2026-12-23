import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

/**
 * Input validation: parses req.body with a zod schema. Unknown fields are rejected or stripped
 * depending on the schema, types are enforced, strings are trimmed/length limited.
 * The parsed (clean) value replaces req.body so routes only ever see validated data.
 */
export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    req.body = schema.parse(req.body);
    next();
  };
}

/** Removes keys starting with "$" or containing "." from any object (defense in depth vs NoSQL injection). */
export function stripMongoOperators<T>(value: T): T {
  if (Array.isArray(value)) return value.map(stripMongoOperators) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      out[k] = stripMongoOperators(v);
    }
    return out as T;
  }
  return value;
}

export const sanitizeBody: RequestHandler = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') req.body = stripMongoOperators(req.body);
  next();
};
