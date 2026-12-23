import crypto from 'node:crypto';
import { Router } from 'express';
import { clearSessionCookie, requireAuth, setSessionCookie } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { loginLimiter } from '../middleware/rateLimits.js';
import { validateBody } from '../middleware/validate.js';
import { hashPassword, UserModel, verifyPassword } from '../models/User.js';
import { loginSchema } from './schemas.js';

export const authRouter = Router();

// A real bcrypt hash of a random string, so unknown emails take as long as wrong passwords.
let dummyHash: Promise<string> | null = null;
const getDummyHash = () => (dummyHash ??= hashPassword(crypto.randomBytes(16).toString('hex')));

authRouter.post('/login', loginLimiter, validateBody(loginSchema), async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  const user = await UserModel.findOne({ email }).select('+passwordHash');
  const ok = await verifyPassword(password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !ok || !user.active) throw new HttpError(401, 'Email or password is incorrect');
  user.lastLoginAt = new Date();
  await user.save();
  setSessionCookie(res, String(user._id));
  res.json({ id: String(user._id), name: user.name, email: user.email, role: user.role });
});

authRouter.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.status(204).end();
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json(req.user);
});
