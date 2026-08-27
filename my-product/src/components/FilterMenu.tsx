import { useEffect, useRef, useState } from 'react';
import type { FilterKey } from '../types/product';

interface Props {
  value: FilterKey;
  counts: Record<FilterKey, number>;
  onChange: (key: FilterKey) => void;
}

const OPTIONS: Array<{ key: FilterKey; label: string; hint: string }> = [
  { key: 'all', label: 'All items', hint: 'Everything in your vault' },
  { key: 'covered', label: 'Warranty / guarantee', hint: 'Has coverage on file' },
  { key: 'uncovered', label: 'No coverage', hint: 'No warranty or guarantee' },
  { key: 'year', label: 'Owned 1+ year', hint: 'A year old or more' },
];

const SHORT: Record<FilterKey, string> = {
  all: 'All items',
  covered: 'Warranty / guarantee',
  uncovered: 'No coverage',
  year: 'Owned 1+ year',
};

export default function FilterMenu({ value, counts, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const active = value !== 'all';

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Filter products"
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
          active
            ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100'
            : 'border-white/10 bg-white/[0.03] text-white/80 hover:border-white/25 hover:text-white'
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 5h16M7 12h10M10 19h4" />
        </svg>
        <span className="max-w-[10rem] truncate">{SHORT[value]}</span>
        <svg viewBox="0 0 24 24" className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="animate-fade-in absolute right-0 z-40 mt-2 w-64 overflow-hidden rounded-2xl border border-white/10 bg-surface-2 p-1.5 shadow-2xl shadow-black/60"
        >
          {OPTIONS.map((opt) => {
            const selected = opt.key === value;
            return (
              <button
                key={opt.key}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  onChange(opt.key);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  selected ? 'bg-emerald-500/12' : 'hover:bg-white/[0.06]'
                }`}
              >
                <span
                  className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                    selected ? 'border-emerald-400 bg-emerald-400' : 'border-white/25'
                  }`}
                  aria-hidden="true"
                >
                  {selected && (
                    <svg viewBox="0 0 24 24" className="h-3 w-3 text-[#04120c]" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m5 13 4 4L19 7" />
                    </svg>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm font-medium ${selected ? 'text-white' : 'text-white/85'}`}>
                    {opt.label}
                  </span>
                  <span className="block text-xs text-white/45">{opt.hint}</span>
                </span>
                <span className="tabular shrink-0 rounded-full bg-white/[0.06] px-2 py-0.5 text-xs font-semibold text-white/60">
                  {counts[opt.key]}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
