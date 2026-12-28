import type { SortOrder } from '../types/product';

interface Props {
  order: SortOrder;
  onToggle: () => void;
}

export default function SortToggle({ order, onToggle }: Props) {
  const newest = order === 'newest';
  const label = newest ? 'Newest first' : 'Oldest first';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`Sorted by ${label}. Click to switch order.`}
      aria-pressed={newest}
      className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] min-h-11 px-4 py-2 text-sm font-medium text-white/80 transition hover:border-white/25 hover:text-white"
    >
      <svg
        viewBox="0 0 24 24"
        className={`h-4 w-4 transition-transform duration-300 ${newest ? '' : 'rotate-180'}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 5v14" />
        <path d="m19 12-7 7-7-7" />
      </svg>
      <span>{label}</span>
    </button>
  );
}
