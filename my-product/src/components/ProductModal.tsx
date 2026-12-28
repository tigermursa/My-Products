import { useEffect, useRef } from 'react';
import { useDialogA11y } from './useDialogA11y';
import type { Duration, Product } from '../types/product';
import {
  activeDuration,
  coverageStatus,
  formatDate,
  formatDuration,
  formatPrice,
  timeOwnedCompact,
  type CoverageStatus,
} from '../utils/time';
import ProductImage from './ProductImage';
import { coverageTone } from './coverage';

interface Props {
  product: Product | null;
  onClose: () => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

const STATE_LABEL: Record<CoverageStatus['state'], string> = {
  active: 'Active',
  expiring: 'Expiring soon',
  expired: 'Expired',
};

function CoverageBlock({
  label,
  duration,
  status,
}: {
  label: string;
  duration: Duration | null;
  status: CoverageStatus | null;
}) {
  if (!duration || !status) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
        <p className="eyebrow text-white/40">{label}</p>
        <p className="mt-1.5 text-sm text-white/45">Not on file</p>
      </div>
    );
  }
  const tone = coverageTone[status.state];
  return (
    <div className={`rounded-xl border p-3.5 ${tone.chip}`}>
      <div className="flex items-center justify-between">
        <p className="eyebrow opacity-80">{label}</p>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
          <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} aria-hidden="true" />
          {STATE_LABEL[status.state]}
        </span>
      </div>
      <p className="mt-2 text-sm font-semibold text-white">{formatDuration(duration)}</p>
      <p className="text-xs">{status.detail}</p>
      <p className="tabular mt-1.5 text-xs text-white/45">Until {formatDate(status.expiresAt)}</p>
    </div>
  );
}

export default function ProductModal({ product, onClose, onEdit, onDelete }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogA11y(panelRef);
  useEffect(() => {
    if (!product) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [product, onClose]);

  if (!product) return null;

  const warranty = coverageStatus(product.purchaseDate, product.warranty);
  const guarantee = coverageStatus(product.purchaseDate, product.guarantee);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="animate-fade-in absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        className="animate-scale-in pv-scroll relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-y-auto rounded-3xl border border-white/10 bg-surface shadow-2xl shadow-black/60 md:flex-row md:overflow-hidden"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white/70 backdrop-blur transition hover:bg-black/60 hover:text-white"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        {/* Image */}
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-white/[0.02] md:aspect-auto md:w-[44%]">
          <ProductImage src={product.imageUrl} alt={product.name} variant="detail" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/45 via-black/10 to-transparent" aria-hidden="true" />
          <span
            title={`Owned for ${activeDuration(product.purchaseDate)}`}
            aria-label={`Owned for ${activeDuration(product.purchaseDate)}`}
            className="tabular-nums absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-400/40 bg-slate-950/80 px-2.5 py-1 text-xs font-semibold text-emerald-300 shadow-lg ring-1 ring-black/30 backdrop-blur-md sm:text-sm"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            Owned {timeOwnedCompact(product.purchaseDate)}
          </span>
        </div>

        {/* Details */}
        <div className="pv-scroll flex flex-1 flex-col gap-5 p-6 md:overflow-y-auto">
          <div>
            <h2 className="font-display text-2xl font-bold leading-tight text-white">
              {product.name}
            </h2>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="tabular text-2xl font-bold text-emerald-300">
                {formatPrice(product.price)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
              <p className="eyebrow text-white/40">Purchased</p>
              <p className="tabular mt-1.5 text-sm font-medium text-white">
                {formatDate(product.purchaseDate)}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
              <p className="eyebrow text-white/40">Owned for</p>
              <p className="mt-1.5 text-sm font-medium text-white">
                {activeDuration(product.purchaseDate)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CoverageBlock label="Warranty" duration={product.warranty} status={warranty} />
            <CoverageBlock label="Guarantee" duration={product.guarantee} status={guarantee} />
          </div>

          <div className="mt-auto flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onEdit(product)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-[#04120c] transition hover:bg-emerald-400"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(product)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-400/30 px-4 py-2.5 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/15"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
              </svg>
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
