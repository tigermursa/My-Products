import 'express';

// Adds the authenticated user's id onto the request once requireAuth runs.
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}
