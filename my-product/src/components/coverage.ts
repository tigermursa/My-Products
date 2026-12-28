import type { CoverageState } from '../utils/time';

/** Consistent colour tones for the three coverage states. */
export const coverageTone: Record<
  CoverageState,
  { chip: string; dot: string; text: string }
> = {
  active: {
    chip: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200',
    dot: 'bg-emerald-400',
    text: 'text-emerald-300',
  },
  expiring: {
    chip: 'border-amber-400/30 bg-amber-400/10 text-amber-100',
    dot: 'bg-amber-400',
    text: 'text-amber-300',
  },
  expired: {
    chip: 'border-rose-400/25 bg-rose-400/10 text-rose-200',
    dot: 'bg-rose-400',
    text: 'text-rose-300',
  },
};

/** Chip styling when an item has no coverage of a given kind. */
export const noCoverageChip = 'border-white/15 bg-white/[0.04] text-slate-300';
