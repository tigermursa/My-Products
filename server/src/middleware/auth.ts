import type { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../lib/tokens';

/**
 * Gate for authenticated routes.
 *
 * The client sends a JWT (issued by POST /auth/login or /auth/register) in the
 * `Authorization: Bearer <token>` header. We verify it and attach the user's id
 * to the request so downstream handlers can scope data to that user.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.header('authorization') ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    res.status(401).json({ error: 'Sign in to continue.' });
    return;
  }

  try {
    const { userId } = verifyToken(token);
    req.userId = userId;
    next();
  } catch {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }
}
