import { rateLimit, ipKeyGenerator } from 'express-rate-limit';

const tooMany = { message: 'Too many requests. Please try again later.' };

/** Global: 300 req / 15 min / IP. */
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: tooMany,
});

/** Auth endpoints: 10 req / 15 min / IP (brute-force guard). */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: tooMany,
});

/** Uploads: 20 req / hour / user (falls back to IP before auth runs). */
export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: tooMany,
  keyGenerator: (req) => req.userId ?? ipKeyGenerator(req.ip ?? ''),
});
