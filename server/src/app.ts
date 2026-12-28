import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import productsRouter from './routes/products';
import authRouter from './routes/auth';
import uploadRouter from './routes/upload';
import { clientOrigins, cookieAuthEnabled } from './config/env';
import { globalLimiter, authLimiter } from './middleware/rateLimit';
import { notFound, errorHandler } from './middleware/errorHandler';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // Correct client IPs behind a single proxy (Vercel etc.) for rate limiting.
  app.set('trust proxy', 1);

  const allowedOrigins = clientOrigins();
  const isProd = process.env.NODE_ENV === 'production';
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com'],
          connectSrc: ["'self'", ...allowedOrigins],
          baseUri: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
    }),
  );
  app.use(compression());

  app.use(
    cors({
      origin(origin, callback) {
        // No Origin header (curl, health checks) is fine; browsers must match.
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        // Dev convenience only: with nothing configured, allow the Vite dev origin.
        if (!isProd && allowedOrigins.length === 0 && origin === 'http://localhost:5173') {
          return callback(null, true);
        }
        callback(new Error(`Origin ${origin} is not allowed.`));
      },
      credentials: cookieAuthEnabled(),
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(globalLimiter);

  app.get('/', (_req, res) => {
    res.json({ message: 'Welcome to the server' });
  });
  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authLimiter, authRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/upload', uploadRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
