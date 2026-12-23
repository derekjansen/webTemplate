import type { RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { UserModel, type Role } from '../models/User.js';
import { HttpError } from './errors.js';

export const AUTH_COOKIE = 'sf_session';
const SESSION_HOURS = 12;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function setSessionCookie(res: Response, userId: string) {
  const token = jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: `${SESSION_HOURS}h` });
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true, // JS in the page can't read it (protects against XSS token theft)
    sameSite: 'strict', // not sent on cross-site requests (protects against CSRF)
    secure: env.isProd, // HTTPS only in production
    maxAge: SESSION_HOURS * 3600_000,
    path: '/api',
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(AUTH_COOKIE, { path: '/api', httpOnly: true, sameSite: 'strict', secure: env.isProd });
}

/** Requires a logged in, active staff user. Re-checks the database so deactivated users lose access. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token || typeof token !== 'string') throw new HttpError(401, 'Please log in');
  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
  } catch {
    throw new HttpError(401, 'Your session has expired, please log in again');
  }
  const user = await UserModel.findById(String(payload.sub)).lean();
  if (!user || !user.active) throw new HttpError(401, 'Please log in');
  req.user = { id: String(user._id), name: user.name, email: user.email, role: user.role as Role };
  next();
};

export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) throw new HttpError(403, 'You do not have permission to do that');
    next();
  };
}
