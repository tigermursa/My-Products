import jwt from 'jsonwebtoken';

// A normal session lasts a week; "remember me" extends it to 30 days. The
// client stores the token and sends it as a Bearer credential on every request
// (see middleware/auth.ts).
const EXPIRES_IN = '7d';
const EXPIRES_IN_REMEMBER = '30d';

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set. Add it to your server .env file.');
  }
  return secret;
}

export interface TokenPayload {
  userId: string;
}

export function signToken(userId: string, remember = false): string {
  return jwt.sign({ userId }, getSecret(), {
    expiresIn: remember ? EXPIRES_IN_REMEMBER : EXPIRES_IN,
  });
}

export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, getSecret());
  if (typeof decoded === 'string' || typeof decoded.userId !== 'string') {
    throw new Error('Invalid token payload.');
  }
  return { userId: decoded.userId };
}
