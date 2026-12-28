interface Props {
  value: string;
  onChange: (value: string) => void;
  /** True while the debounced query hasn't caught up with the input. */
  pending?: boolean;
}

export default function SearchBar({ value, onChange, pending = false }: Props) {
  return (
    <div className="relative w-full">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/35">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search by name…"
        aria-label="Search products"
        className="w-full rounded-full border border-white/10 bg-white/[0.03] py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-emerald-400/50 focus:bg-white/[0.05]"
      />
      {pending && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2" aria-label="Searching" role="status">
          <svg viewBox="0 0 24 24" className="h-4 w-4 animate-spin text-emerald-300" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-6.22-8.56" strokeLinecap="round" />
          </svg>
        </span>
      )}
      {value && !pending && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-1.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-white/40 transition hover:bg-white/10 hover:text-white"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}
