import { Router } from 'express';
import Product from '../models/Product';
import { requireAuth } from '../middleware/auth';
import { validate, validateObjectId, escapeRegex, productSchema, productQuerySchema } from '../lib/validation';

const router = Router();

// Every product route requires a signed-in user; data is scoped to that user.
router.use(requireAuth);

// GET /api/products?q=&page=&limit=
// Default (no page/limit): legacy contract — a bare Product[] array.
// With page and/or limit: { items, total, page, limit } (limit default 24, max 100).
router.get('/', validate(productQuerySchema, 'query'), async (req, res) => {
  const { q = '', page, limit } = req.query as {
    q?: string;
    page?: number;
    limit?: number;
  };
  const filter: Record<string, unknown> = { owner: req.userId };
  if (q.trim()) {
    filter.name = { $regex: escapeRegex(q.trim()), $options: 'i' };
  }
  res.setHeader('Cache-Control', 'no-store');

  if (page === undefined && limit === undefined) {
    const products = await Product.find(filter)
      .sort({ purchaseDate: -1, createdAt: -1 })
      .lean();
    res.json(products);
    return;
  }

  const pageNum = page ?? 1;
  const limitNum = Math.min(limit ?? 24, 100);
  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort({ purchaseDate: -1, createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ items, total, page: pageNum, limit: limitNum });
});

// POST /api/products — add a product to the user's vault.
router.post('/', validate(productSchema), async (req, res) => {
  try {
    const product = await Product.create({ ...req.body, owner: req.userId });
    res.status(201).json(product);
  } catch (err) {
    console.error('[products] create error:', err);
    res.status(400).json({ message: 'Failed to create product.' });
  }
});

// PUT /api/products/:id — update one of the user's products.
router.put('/:id', validateObjectId, validate(productSchema), async (req, res) => {
  try {
    const updated = await Product.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      { $set: req.body },
      { new: true, runValidators: true },
    ).lean();
    if (!updated) {
      res.status(404).json({ message: 'Product not found.' });
      return;
    }
    res.json(updated);
  } catch (err) {
    console.error('[products] update error:', err);
    res.status(400).json({ message: 'Failed to update product.' });
  }
});

// DELETE /api/products/:id — remove one of the user's products.
router.delete('/:id', validateObjectId, async (req, res) => {
  const deleted = await Product.findOneAndDelete({
    _id: req.params.id,
    owner: req.userId,
  }).lean();
  if (!deleted) {
    res.status(404).json({ message: 'Product not found.' });
    return;
  }
  res.json({ success: true, id: req.params.id });
});

export default router;
