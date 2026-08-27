/** A span of time, used for warranty and guarantee coverage. */
export interface Duration {
  years: number;
  months: number;
  days: number;
}

export interface Product {
  _id: string;
  /** Owner id (present on API responses; not needed by the UI). */
  owner?: string;
  name: string;
  price: number;
  /** ISO date string as returned by the API. */
  purchaseDate: string;
  /** Coverage measured from the purchase date, or null when none. */
  warranty: Duration | null;
  guarantee: Duration | null;
  imageUrl: string;
  createdAt: string;
  updatedAt?: string;
}

export type SortOrder = 'newest' | 'oldest';

/** Vault filters: all, has coverage, no coverage, owned a year or more. */
export type FilterKey = 'all' | 'covered' | 'uncovered' | 'year';

/** Payload for creating or updating a product (image already uploaded). */
export interface ProductInput {
  name: string;
  price: number;
  purchaseDate: string;
  warranty: Duration | null;
  guarantee: Duration | null;
  imageUrl: string;
}
