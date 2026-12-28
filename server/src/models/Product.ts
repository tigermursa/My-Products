import { Schema, model, type InferSchemaType } from 'mongoose';

// Coverage (warranty / guarantee) is stored as a duration measured from the
// product's purchase date. The expiry date and "time left" are derived on the
// client. `_id: false` keeps it a lightweight embedded value, not a subdoc.
const durationSchema = new Schema(
  {
    years: { type: Number, default: 0, min: 0 },
    months: { type: Number, default: 0, min: 0 },
    days: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const productSchema = new Schema(
  {
    // Every product belongs to exactly one user (their private vault).
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    purchaseDate: { type: Date, required: true },
    // null when the item has no warranty / guarantee.
    warranty: { type: durationSchema, default: null },
    guarantee: { type: durationSchema, default: null },
    // Optional — the client shows a placeholder when this is empty.
    imageUrl: { type: String, default: '' },
  },
  { timestamps: true, versionKey: false },
);

// List order (purchaseDate desc, then createdAt) and name search, both
// always scoped by owner.
productSchema.index({ owner: 1, purchaseDate: -1, createdAt: -1 });
productSchema.index({ owner: 1, name: 1 });

export type ProductDoc = InferSchemaType<typeof productSchema>;

const Product = model('Product', productSchema);

export default Product;
