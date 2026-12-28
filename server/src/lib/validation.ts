import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';

/* Shared input schemas (zod). Every body/query is parsed at the route
 * boundary; unknown fields are rejected via .strict(). */

const email = z
  .string({ message: 'Enter a valid email address.' })
  .trim()
  .toLowerCase()
  .email('Enter a valid email address.')
  .max(254);

const strongPassword = z
  .string({ message: 'Enter a password.' })
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must be at most 72 characters.')
  .refine((p) => /[a-zA-Z]/.test(p) && /\d/.test(p), {
    message: 'Password must contain at least one letter and one number.',
  });

export const registerSchema = z
  .strictObject({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
    email,
    password: strongPassword,
    securityQuestion: z.string().trim().min(1, 'Choose a security question.').max(200),
    securityAnswer: z.string().trim().min(2, 'Enter an answer to your security question.').max(200),
    remember: z.boolean().optional(),
  })
  .transform((v) => ({ ...v, remember: v.remember ?? false }));

export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1, 'Enter your password.').max(72),
  remember: z.boolean().optional(),
});

export const forgotQuestionSchema = z.strictObject({ email });

export const resetSchema = z.strictObject({
  email,
  answer: z.string().trim().min(1, 'Answer your security question.').max(200),
  password: strongPassword,
  remember: z.boolean().optional(),
});

const durationPart = (max: number) =>
  z.number().int('Coverage values must be whole numbers.').min(0).max(max);

export const durationSchema = z
  .strictObject({
    years: durationPart(50),
    months: durationPart(600),
    days: durationPart(18250),
  })
  .nullable()
  .optional()
  .transform((d) => {
    if (!d || (d.years === 0 && d.months === 0 && d.days === 0)) return null;
    return d;
  });

const purchaseDate = z
  .string({ message: 'A valid purchase date is required.' })
  .refine(
    (v) => {
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) return false;
      // Date-only values (YYYY-MM-DD) are compared by calendar day so
      // "today" is allowed in any timezone; datetimes must not be future.
      if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
        const today = new Date();
        const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        return v <= todayStr;
      }
      return d.getTime() <= Date.now();
    },
    { message: 'Purchase date cannot be in the future.' },
  )
  .transform((v) => new Date(v));

export const productSchema = z.strictObject({
  name: z.string().trim().min(1, 'A product name is required.').max(200),
  price: z
    .number({ message: 'Price must be a number.' })
    .finite('Price must be a finite number.')
    .min(0, 'Price must be a non-negative number.')
    .max(1_000_000_000),
  purchaseDate,
  warranty: durationSchema,
  guarantee: durationSchema,
  imageUrl: z
    .union([z.literal(''), z.string().url('Image URL must be a valid URL.').max(2048)])
    .optional()
    .transform((v) => v ?? ''),
});

export const productQuerySchema = z.object({
  q: z.string().max(200, 'Search query is too long.').optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

/** Parse + replace req[target]; 400 { message } on failure. */
export function validate(
  schema: z.ZodTypeAny,
  target: 'body' | 'query' = 'body',
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(target === 'body' ? req.body ?? {} : req.query);
    if (!result.success) {
      const message = result.error.issues
        .map((i) => (i.path.length ? `${i.path.join('.')}: ${i.message}` : i.message))
        .join('; ');
      res.status(400).json({ message });
      return;
    }
    if (target === 'body') req.body = result.data;
    else (req as { query: unknown }).query = result.data;
    next();
  };
}

/** Reject malformed :id params with 400 instead of a 500 CastError. */
export function validateObjectId(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ message: 'Invalid product id.' });
    return;
  }
  next();
}

/** Escape user input before using it in a regex search (regex-injection guard). */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
