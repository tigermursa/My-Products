import type { Request, Response, NextFunction } from 'express';
import { verifyToken, readCookie, TOKEN_COOKIE } from '../lib/tokens';
import { cookieAuthEnabled } from '../config/env';

/**
 * Gate for authenticated routes. Accepts the JWT as a Bearer header (the
 * existing client contract) or — when COOKIE_AUTH=true — from the httpOnly
 * `pv_token` cookie issued alongside it.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.header('authorization') ?? '';
  const [scheme, bearerToken] = header.split(' ');
  const token =
    scheme === 'Bearer' && bearerToken
      ? bearerToken
      : cookieAuthEnabled()
        ? readCookie(req, TOKEN_COOKIE)
        : null;

  if (!token) {
    res.status(401).json({ message: 'Sign in to continue.' });
    return;
  }

  try {
    const { userId } = verifyToken(token);
    req.userId = userId;
    next();
  } catch {
    res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
  }
}
