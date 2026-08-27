interface Props {
  variant?: 'empty' | 'no-results';
  query?: string;
  onAdd?: () => void;
  onClear?: () => void;
}

export default function EmptyState({
  variant = 'empty',
  query,
  onAdd,
  onClear,
}: Props) {
  if (variant === 'no-results') {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/12 bg-surface/40 px-6 py-20 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-white/5 text-white/50">
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </svg>
        </div>
        <h2 className="font-display mt-5 text-xl font-semibold text-white">
          No matches
        </h2>
        <p className="mt-2 max-w-sm text-sm text-white/55">
          Nothing in your vault matches{' '}
          {query ? <span className="text-white/80">“{query}”</span> : 'the current filter'}.
        </p>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/12 px-5 py-2.5 text-sm font-medium text-white/80 transition hover:border-white/30 hover:text-white"
          >
            Reset view
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="animate-fade-in flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-surface/40 px-6 py-20 text-center">
      <div className="animate-float grid h-16 w-16 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-300">
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 7 12 3 4 7l8 4 8-4Z" />
          <path d="m4 7 8 4v10L4 17V7Z" />
          <path d="M20 7v10l-8 4" />
        </svg>
      </div>
      <h2 className="font-display mt-5 text-xl font-semibold text-white">
        Your vault is empty
      </h2>
      <p className="mt-2 max-w-sm text-sm text-white/55">
        Add the things you own to track their price, purchase date, warranty and
        guarantee — all in one place.
      </p>
      {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-[#04120c] transition hover:bg-emerald-400"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add your first product
        </button>
      )}
    </div>
  );
}
