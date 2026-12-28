import type { Response } from 'express';
import jwt from 'jsonwebtoken';
import {
  JWT_AUDIENCE,
  JWT_ISSUER,
  MIN_JWT_SECRET_LENGTH,
  cookieAuthEnabled,
} from '../config/env';

// A normal session lasts a week; "remember me" extends it to 30 days. The
// client stores the token and sends it as a Bearer credential on every request
// (see middleware/auth.ts). When COOKIE_AUTH=true the same JWT is ALSO set as
// an httpOnly cookie and either credential is accepted.
const EXPIRES_IN = '7d';
const EXPIRES_IN_REMEMBER = '30d';
export const TOKEN_COOKIE = 'pv_token';

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error('JWT_SECRET is not set or is shorter than 32 characters.');
  }
  return secret;
}

export interface TokenPayload {
  userId: string;
}

export function signToken(userId: string, remember = false): string {
  return jwt.sign({ userId }, getSecret(), {
    expiresIn: remember ? EXPIRES_IN_REMEMBER : EXPIRES_IN,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
}

export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, getSecret(), {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
  if (typeof decoded === 'string' || typeof decoded.userId !== 'string') {
    throw new Error('Invalid token payload.');
  }
  return { userId: decoded.userId };
}

/** Minimal Cookie-header reader (avoids a cookie-parser dependency). */
export function readCookie(req: { headers: Record<string, string | string[] | undefined> }, name: string): string | null {
  const header = req.headers.cookie;
  if (!header || typeof header !== 'string') return null;
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

function cookieOptions(remember: boolean) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: (remember ? 30 : 7) * 24 * 60 * 60 * 1000,
  };
}

/** When COOKIE_AUTH is on, mirror the Bearer token into an httpOnly cookie. */
export function issueAuthCookie(res: Response, token: string, remember: boolean): void {
  if (!cookieAuthEnabled()) return;
  res.cookie(TOKEN_COOKIE, token, cookieOptions(remember));
}

export function clearAuthCookie(res: Response): void {
  if (!cookieAuthEnabled()) return;
  res.clearCookie(TOKEN_COOKIE, { ...cookieOptions(false), maxAge: undefined });
}
