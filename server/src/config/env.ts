// Fail-fast environment validation, run before the server binds a port.
export const JWT_ISSUER = 'product-vault';
export const JWT_AUDIENCE = 'product-vault-api';
export const MIN_JWT_SECRET_LENGTH = 32;

export function cookieAuthEnabled(): boolean {
  return process.env.COOKIE_AUTH === 'true';
}

export function validateEnv(): void {
  const missing: string[] = [];
  if (!process.env.MONGODB_URI) missing.push('MONGODB_URI');
  if (!process.env.JWT_SECRET) missing.push('JWT_SECRET');
  if (missing.length > 0) {
    throw new Error(
      `[env] Missing required environment variable(s): ${missing.join(', ')}. See server/.env.example.`,
    );
  }
  if ((process.env.JWT_SECRET as string).length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(
      `[env] JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters. Generate one with: openssl rand -hex 32`,
    );
  }
  if (process.env.NODE_ENV === 'production' && !process.env.CLIENT_ORIGIN) {
    throw new Error(
      '[env] CLIENT_ORIGIN must be set in production (comma-separated allowed origins).',
    );
  }
}

/** Allowed CORS origins from CLIENT_ORIGIN (comma-separated), trimmed. */
export function clientOrigins(): string[] {
  return (process.env.CLIENT_ORIGIN ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}
