import { Router } from 'express';
import Product from '../models/Product';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Every product route requires a signed-in user; data is scoped to that user.
router.use(requireAuth);

interface Duration {
  years: number;
  months: number;
  days: number;
}

interface ValidatedFields {
  name: string;
  price: number;
  purchaseDate: Date;
  warranty: Duration | null;
  guarantee: Duration | null;
  imageUrl: string;
}

/** Coerce a client-supplied duration; all-zero (or absent) means "no coverage". */
function parseDuration(value: unknown): Duration | null {
  if (value === null || value === undefined || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const years = Math.max(0, Math.floor(Number(v.years) || 0));
  const months = Math.max(0, Math.floor(Number(v.months) || 0));
  const days = Math.max(0, Math.floor(Number(v.days) || 0));
  if (years === 0 && months === 0 && days === 0) return null;
  return { years, months, days };
}

/** Escape user input before using it in a regex search. */
function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validateBody(body: Record<string, unknown>): { data?: ValidatedFields; error?: string } {
  const { name, price, purchaseDate, warranty, guarantee, imageUrl } = body;

  if (typeof name !== 'string' || !name.trim()) {
    return { error: 'A product name is required.' };
  }
  const numericPrice = Number(price);
  if (Number.isNaN(numericPrice) || numericPrice < 0) {
    return { error: 'Price must be a non-negative number.' };
  }
  if (typeof purchaseDate !== 'string' && typeof purchaseDate !== 'number') {
    return { error: 'A valid purchase date is required.' };
  }
  const date = new Date(purchaseDate);
  if (Number.isNaN(date.getTime())) {
    return { error: 'A valid purchase date is required.' };
  }

  return {
    data: {
      name: name.trim(),
      price: numericPrice,
      purchaseDate: date,
      warranty: parseDuration(warranty),
      guarantee: parseDuration(guarantee),
      imageUrl: typeof imageUrl === 'string' ? imageUrl : '',
    },
  };
}

// GET /api/products?q= — the user's products, optionally filtered by name.
router.get('/', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const filter: Record<string, unknown> = { owner: req.userId };
  if (q) {
    filter.name = { $regex: escapeRegex(q), $options: 'i' };
  }
  const products = await Product.find(filter)
    .sort({ purchaseDate: -1, createdAt: -1 })
    .lean();
  res.json(products);
});

// POST /api/products — add a product to the user's vault.
router.post('/', async (req, res) => {
  const { data, error } = validateBody(req.body ?? {});
  if (!data) {
    res.status(400).json({ error });
    return;
  }
  try {
    const product = await Product.create({ ...data, owner: req.userId });
    res.status(201).json(product);
  } catch (err) {
    console.error('[products] create error:', err);
    res.status(400).json({ error: 'Failed to create product.' });
  }
});

// PUT /api/products/:id — update one of the user's products.
router.put('/:id', async (req, res) => {
  const { data, error } = validateBody(req.body ?? {});
  if (!data) {
    res.status(400).json({ error });
    return;
  }
  try {
    const updated = await Product.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      { $set: data },
      { new: true, runValidators: true },
    ).lean();
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json(updated);
  } catch (err) {
    console.error('[products] update error:', err);
    res.status(400).json({ error: 'Failed to update product.' });
  }
});

// DELETE /api/products/:id — remove one of the user's products.
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Product.findOneAndDelete({
      _id: req.params.id,
      owner: req.userId,
    });
    if (!deleted) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ success: true, id: req.params.id });
  } catch {
    res.status(400).json({ error: 'Invalid product id.' });
  }
});

export default router;
