import { formatPrice } from '../utils/time';

interface Props {
  count: number;
  totalValue: number;
}

/** Two calm tiles summarising the vault — shown above the search bar. */
export default function VaultStats({ count, totalValue }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:max-w-md">
      <div className="rounded-2xl border border-white/10 bg-surface/60 p-4">
        <div className="flex items-center gap-2 text-white/45">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 7 12 3 4 7l8 4 8-4Z" />
            <path d="m4 7 8 4v10L4 17V7Z" />
            <path d="M20 7v10l-8 4" />
          </svg>
          <span className="eyebrow">Items</span>
        </div>
        <p className="tabular mt-2 font-display text-2xl font-bold text-white">{count}</p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-surface/60 p-4">
        <div className="flex items-center gap-2 text-white/45">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 7h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
            <path d="M3 7V5a2 2 0 0 1 2-2h11" />
            <path d="M16 12h2" />
          </svg>
          <span className="eyebrow">Total value</span>
        </div>
        <p className="tabular mt-2 font-display text-2xl font-bold text-emerald-300">
          {formatPrice(totalValue)}
        </p>
      </div>
    </div>
  );
}
