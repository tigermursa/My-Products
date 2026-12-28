import { memo, type KeyboardEvent } from 'react';
import type { Product } from '../types/product';
import {
  activeDuration,
  coverageStatus,
  formatDate,
  formatPrice,
  timeOwnedCompact,
  type CoverageStatus,
} from '../utils/time';
import ProductImage from './ProductImage';
import { coverageTone, noCoverageChip } from './coverage';

interface Props {
  product: Product;
  onOpen: (product: Product) => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  /** Entrance stagger — grid passes the index (number props keep memo effective). */
  index?: number;
}

const STATE_LABEL: Record<CoverageStatus['state'], string> = {
  active: 'Active',
  expiring: 'Expiring soon',
  expired: 'Expired',
};

function CoverageChip({ label, status }: { label: string; status: CoverageStatus | null }) {
  if (!status) {
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.7rem] font-medium ${noCoverageChip}`}>
        No {label.toLowerCase()}
      </span>
    );
  }
  const tone = coverageTone[status.state];
  return (
    <span
      title={`${label}: ${status.detail}`}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.7rem] font-medium ${tone.chip}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} aria-hidden="true" />
      {/* Text label, not colour-only: "Warranty · Expired" */}
      {label} · {STATE_LABEL[status.state]}
    </span>
  );
}

function ProductCard({ product, onOpen, onEdit, onDelete, index = 0 }: Props) {
  const warranty = coverageStatus(product.purchaseDate, product.warranty);
  const guarantee = coverageStatus(product.purchaseDate, product.guarantee);

  // The card's glow is driven by warranty status — the signature signal.
  let glow = 'border-white/10';
  if (warranty?.state === 'active') glow = 'glow-active';
  else if (warranty?.state === 'expiring') glow = 'glow-expiring';
  else if (warranty?.state === 'expired') glow = 'border-rose-400/25';

  const needsAttention = warranty && warranty.state !== 'active';

  const ownedCompact = timeOwnedCompact(product.purchaseDate);
  const ownedFull = activeDuration(product.purchaseDate);

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpen(product);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(product)}
      onKeyDown={handleKey}
      aria-label={`${product.name}. View details.`}
      style={{ animationDelay: `${Math.min(index, 11) * 40}ms` }}
      className={`animate-rise group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border bg-surface transition duration-300 motion-safe:hover:-translate-y-1 hover:shadow-xl hover:shadow-black/40 motion-safe:active:scale-[0.99] ${glow}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-white/[0.02]">
        <ProductImage src={product.imageUrl} alt={product.name} />
        {/* Scrims keep overlay controls readable on any photo (bright or dark). */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/45 via-black/10 to-transparent" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 to-transparent" aria-hidden="true" />

        {/*
          Time owned — the headline signal. Dark glass pill (not a translucent
          light fill) so it stays ≥4.5:1 over white/dark/busy photos alike;
          distinct from the warranty glow below. Full duration in title/aria.
        */}
        <span
          title={`Owned for ${ownedFull}`}
          aria-label={`Owned for ${ownedFull}`}
          className="tabular-nums absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-400/40 bg-slate-950/80 px-2.5 py-1 text-xs font-semibold text-emerald-300 shadow-lg ring-1 ring-black/30 backdrop-blur-md sm:text-sm"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          {ownedCompact}
        </span>

        {/* Actions — always shown on touch, hover/focus-reveal on desktop */}
        <div className="absolute left-2 top-2 flex gap-1.5 opacity-100 transition duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <button
            type="button"
            aria-label={`Edit ${product.name}`}
            onClick={(e) => {
              e.stopPropagation();
              onEdit(product);
            }}
            className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-black/55 text-white/80 backdrop-blur transition hover:bg-black/70 hover:text-white"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </button>
          <button
            type="button"
            aria-label={`Delete ${product.name}`}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(product);
            }}
            className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-black/55 text-white/80 backdrop-blur transition hover:bg-rose-500/80 hover:text-white"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <h3 className="font-display line-clamp-1 text-base font-semibold text-white">
          {product.name}
        </h3>
        <div className="flex items-baseline justify-between gap-2">
          <span className="tabular text-lg font-bold text-emerald-300">
            {formatPrice(product.price)}
          </span>
          <span className="tabular text-xs text-white/60">
            {formatDate(product.purchaseDate)}
          </span>
        </div>

        {needsAttention && (
          <p className={`text-xs font-medium ${coverageTone[warranty.state].text}`}>
            {warranty.detail}
          </p>
        )}

        <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
          <CoverageChip label="Warranty" status={warranty} />
          <CoverageChip label="Guarantee" status={guarantee} />
        </div>
      </div>
    </div>
  );
}

export default memo(ProductCard);
