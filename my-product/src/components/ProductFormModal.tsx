import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from 'react';
import toast from 'react-hot-toast';
import {
  apiErrorMessage,
  createProduct,
  updateProduct,
  uploadImage,
} from '../api/client';
import type { Duration, Product, ProductInput } from '../types/product';
import { toDateInputValue, todayInputValue } from '../utils/time';
import ProductImage from './ProductImage';
import { useDialogA11y } from './useDialogA11y';

interface Props {
  product: Product | null;
  onClose: () => void;
  onSaved: (product: Product) => void;
  /** Optimistic edit: show the new values immediately; reverted on failure. */
  onOptimistic?: (product: Product) => void;
  onRevert?: (product: Product) => void;
}

interface DurationField {
  on: boolean;
  years: string;
  months: string;
  days: string;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const fieldClass =
  'w-full rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-emerald-400/60 focus:bg-white/[0.05]';
const labelClass = 'mb-1.5 block text-xs font-medium text-white/60';

function initDuration(duration: Duration | null | undefined): DurationField {
  if (!duration) return { on: false, years: '', months: '', days: '' };
  return {
    on: true,
    years: duration.years ? String(duration.years) : '',
    months: duration.months ? String(duration.months) : '',
    days: duration.days ? String(duration.days) : '',
  };
}

function buildDuration(field: DurationField): Duration | null {
  if (!field.on) return null;
  const years = Math.max(0, Math.trunc(Number(field.years) || 0));
  const months = Math.max(0, Math.trunc(Number(field.months) || 0));
  const days = Math.max(0, Math.trunc(Number(field.days) || 0));
  if (years === 0 && months === 0 && days === 0) return null;
  return { years, months, days };
}

function DurationFields({
  label,
  hint,
  value,
  onChange,
  error,
}: {
  label: string;
  hint: string;
  value: DurationField;
  onChange: (next: DurationField) => void;
  error?: string;
}) {
  const set = (patch: Partial<DurationField>) => onChange({ ...value, ...patch });
  const parts: Array<{ key: 'years' | 'months' | 'days'; label: string }> = [
    { key: 'years', label: 'Years' },
    { key: 'months', label: 'Months' },
    { key: 'days', label: 'Days' },
  ];

  return (
    <div
      className={`rounded-2xl border p-4 transition ${
        value.on
          ? 'border-emerald-400/25 bg-emerald-400/[0.04]'
          : 'border-white/10 bg-white/[0.02]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-white">{label}</p>
          <p className="mt-0.5 text-xs text-white/45">{hint}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={value.on}
          aria-label={`Toggle ${label}`}
          onClick={() => set({ on: !value.on })}
          className={`relative h-6 w-11 shrink-0 rounded-full transition ${
            value.on ? 'bg-emerald-500' : 'bg-white/15'
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
              value.on ? 'left-[1.375rem]' : 'left-0.5'
            }`}
          />
        </button>
      </div>

      {error && (
        <p className="mt-2 text-xs text-rose-300" role="alert">{error}</p>
      )}

      {value.on && (
        <div className="animate-fade-in mt-3.5 grid grid-cols-3 gap-2">
          {parts.map((part) => (
            <label key={part.key} className="block">
              <span className="mb-1 block text-[0.7rem] font-medium text-white/50">
                {part.label}
              </span>
              <input
                type="number"
                min="0"
                max={part.key === 'years' ? 50 : part.key === 'months' ? 600 : 18250}
                inputMode="numeric"
                value={value[part.key]}
                onChange={(e) =>
                  set({ [part.key]: e.target.value } as Partial<DurationField>)
                }
                placeholder="0"
                className="tabular w-full rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-center text-sm text-white outline-none transition focus:border-emerald-400/60"
              />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductFormModal({ product, onClose, onSaved, onOptimistic, onRevert }: Props) {
  const editing = Boolean(product);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogA11y(panelRef);

  const [name, setName] = useState(product?.name ?? '');
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [purchaseDate, setPurchaseDate] = useState(
    product ? toDateInputValue(product.purchaseDate) : todayInputValue(),
  );
  const [existingImageUrl, setExistingImageUrl] = useState(product?.imageUrl ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [warranty, setWarranty] = useState<DurationField>(() =>
    initDuration(product?.warranty),
  );
  const [guarantee, setGuarantee] = useState<DurationField>(() =>
    initDuration(product?.guarantee),
  );
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const setFieldError = (key: string, message: string | undefined) =>
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (message) next[key] = message;
      else delete next[key];
      return next;
    });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const acceptFile = useCallback((next: File | null) => {
    if (!next) return;
    if (!ALLOWED_IMAGE_TYPES.includes(next.type)) {
      setError('Please choose a JPEG, PNG, or WebP image.');
      return;
    }
    if (next.size > MAX_IMAGE_BYTES) {
      setError('Image must be under 5 MB.');
      return;
    }
    setError(null);
    setFile(next);
    setPreview(URL.createObjectURL(next));
  }, []);

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    acceptFile(event.dataTransfer.files?.[0] ?? null);
  };

  const removeImage = () => {
    setFile(null);
    setPreview(null);
    setExistingImageUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const shownImage = preview ?? (existingImageUrl || null);
  const hasImage = Boolean(shownImage);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const priceNum = Number(price);
    const nextErrors: Record<string, string> = {};
    if (!trimmedName) nextErrors.name = 'Enter a product name.';
    else if (trimmedName.length > 200) nextErrors.name = 'Name must be 200 characters or fewer.';
    if (price.trim() === '' || Number.isNaN(priceNum) || priceNum < 0) {
      nextErrors.price = 'Enter a valid price (0 or more).';
    }
    if (!purchaseDate) nextErrors.purchaseDate = 'Choose the purchase date.';
    else if (purchaseDate > todayInputValue()) nextErrors.purchaseDate = 'Date cannot be in the future.';
    if (warranty.on && !buildDuration(warranty)) {
      nextErrors.warranty = 'Enter a warranty length, or turn the warranty off.';
    }
    if (guarantee.on && !buildDuration(guarantee)) {
      nextErrors.guarantee = 'Enter a guarantee length, or turn the guarantee off.';
    }
    for (const [key, field] of [['warranty', warranty], ['guarantee', guarantee]] as const) {
      if (!field.on || nextErrors[key]) continue;
      if (Number(field.years) > 50 || Number(field.months) > 600 || Number(field.days) > 18250) {
        nextErrors[key] = 'Coverage is too long — check the years/months/days.';
      }
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    // Optimistic edit for existing products (reverted below on failure).
    let optimisticSent = false;
    if (product && onOptimistic) {
      onOptimistic({
        ...product,
        name: trimmedName,
        price: priceNum,
        purchaseDate: new Date(purchaseDate).toISOString(),
        warranty: buildDuration(warranty),
        guarantee: buildDuration(guarantee),
        imageUrl: preview ?? existingImageUrl,
      });
      optimisticSent = true;
    }

    setSubmitting(true);
    try {
      let imageUrl = existingImageUrl;
      if (file) {
        imageUrl = await uploadImage(file);
      }
      const input: ProductInput = {
        name: trimmedName,
        price: priceNum,
        purchaseDate,
        warranty: buildDuration(warranty),
        guarantee: buildDuration(guarantee),
        imageUrl,
      };
      const saved = product
        ? await updateProduct(product._id, input)
        : await createProduct(input);
      toast.success(editing ? 'Product updated.' : 'Product added.');
      onSaved(saved);
      onClose();
    } catch (err) {
      if (optimisticSent && product) onRevert?.(product);
      setError(apiErrorMessage(err, 'Could not save the product.'));
      setSubmitting(false);
    }
  };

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
        aria-label={editing ? 'Edit product' : 'Add product'}
        className="animate-scale-in pv-scroll relative z-10 flex max-h-[92vh] w-full max-w-lg flex-col overflow-y-auto rounded-3xl border border-white/10 bg-surface shadow-2xl shadow-black/60"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-surface/95 px-6 py-4 backdrop-blur">
          <h2 className="font-display text-lg font-bold text-white">
            {editing ? 'Edit product' : 'Add product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 place-items-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-white"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={submit} className="space-y-5 p-6">
          {/* Image */}
          <div>
            <span className={labelClass}>Photo (optional)</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => acceptFile(e.target.files?.[0] ?? null)}
            />
            {hasImage ? (
              <div className="relative overflow-hidden rounded-2xl border border-white/10">
                <div className="aspect-[16/9] w-full bg-white/[0.02]">
                  <ProductImage src={shownImage} alt="Selected product" />
                </div>
                <div className="absolute bottom-2 right-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-full border border-white/15 bg-black/60 px-3 py-1.5 text-xs font-medium text-white backdrop-blur transition hover:bg-black/75"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={removeImage}
                    className="rounded-full border border-white/15 bg-black/60 px-3 py-1.5 text-xs font-medium text-white backdrop-blur transition hover:bg-rose-500/70"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDrop={onDrop}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setDragging(false);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-8 text-center transition ${
                  dragging
                    ? 'border-emerald-400/60 bg-emerald-400/[0.06]'
                    : 'border-white/15 bg-white/[0.02] hover:border-white/30'
                }`}
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/5 text-emerald-300">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <path d="M17 8 12 3 7 8" />
                    <path d="M12 3v13" />
                  </svg>
                </span>
                <p className="text-sm font-medium text-white/80">
                  Drag an image here, or <span className="text-emerald-300">browse</span>
                </p>
                <p className="text-xs text-white/40">
                  Optional — a placeholder is shown if you skip it.
                </p>
              </div>
            )}
          </div>

          {/* Name */}
          <div>
            <label htmlFor="pf-name" className={labelClass}>Product name</label>
            <input
              id="pf-name"
              type="text"
              maxLength={200}
              value={name}
              onChange={(e) => { setName(e.target.value); setFieldError('name', undefined); }}
              placeholder="e.g. Sony WH-1000XM5 headphones"
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'pf-name-error' : undefined}
              className={fieldClass}
            />
            {fieldErrors.name && (
              <p id="pf-name-error" className="mt-1 text-xs text-rose-300" role="alert">{fieldErrors.name}</p>
            )}
          </div>

          {/* Price + date */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-price" className={labelClass}>Price (৳ BDT)</label>
              <input
                id="pf-price"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={price}
                onChange={(e) => { setPrice(e.target.value); setFieldError('price', undefined); }}
                placeholder="0.00"
                aria-invalid={Boolean(fieldErrors.price)}
                aria-describedby={fieldErrors.price ? 'pf-price-error' : undefined}
                className={`tabular ${fieldClass}`}
              />
              {fieldErrors.price && (
                <p id="pf-price-error" className="mt-1 text-xs text-rose-300" role="alert">{fieldErrors.price}</p>
              )}
            </div>
            <div>
              <label htmlFor="pf-date" className={labelClass}>Purchase date</label>
              <input
                id="pf-date"
                type="date"
                max={todayInputValue()}
                value={purchaseDate}
                onChange={(e) => { setPurchaseDate(e.target.value); setFieldError('purchaseDate', undefined); }}
                aria-invalid={Boolean(fieldErrors.purchaseDate)}
                aria-describedby={fieldErrors.purchaseDate ? 'pf-date-error' : undefined}
                className={`tabular ${fieldClass}`}
              />
              {fieldErrors.purchaseDate && (
                <p id="pf-date-error" className="mt-1 text-xs text-rose-300" role="alert">{fieldErrors.purchaseDate}</p>
              )}
            </div>
          </div>

          {/* Coverage */}
          <div className="space-y-3">
            <DurationFields
              label="Warranty"
              hint="How long the manufacturer covers repairs."
              value={warranty}
              onChange={(v) => { setWarranty(v); setFieldError('warranty', undefined); }}
              error={fieldErrors.warranty}
            />
            <DurationFields
              label="Guarantee"
              hint="Any satisfaction or money-back guarantee."
              value={guarantee}
              onChange={(v) => { setGuarantee(v); setFieldError('guarantee', undefined); }}
              error={fieldErrors.guarantee}
            />
          </div>

          {error && (
            <p className="rounded-lg border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-sm text-rose-200">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-white/70 transition hover:border-white/25 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-[#04120c] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && (
                <svg viewBox="0 0 24 24" className="h-4 w-4 animate-spin" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <path d="M21 12a9 9 0 1 1-6.22-8.56" strokeLinecap="round" />
                </svg>
              )}
              {submitting ? 'Saving…' : editing ? 'Save changes' : 'Add product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
