import type { ErrorRequestHandler, RequestHandler } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';

/** 404 for unknown routes. */
export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ message: 'Not found' });
};

/**
 * Central error handler. Never leaks stack traces; in production the client
 * only sees a generic message. Errors are logged server-side with context.
 */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Image must be 5 MB or smaller.'
        : `Upload error: ${err.message}`;
    res.status(400).json({ message });
    return;
  }
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    res.status(400).json({ message: 'Invalid request.' });
    return;
  }
  console.error(
    `[error] ${new Date().toISOString()} ${req.method} ${req.originalUrl} user=${req.userId ?? '-'}:`,
    err,
  );
  const isProd = process.env.NODE_ENV === 'production';
  const message =
    !isProd && err instanceof Error ? err.message : 'Internal server error';
  const status =
    err instanceof Error && 'status' in err && typeof (err as { status: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 500;
  res.status(status).json({ message });
};
