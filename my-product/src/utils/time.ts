import type { Duration } from "../types/product";

/**
 * Date, duration + money helpers.
 *
 * "Time owned" is the headline badge on each card. `timeOwnedCompact` keeps the
 * two largest non-zero calendar units, e.g. "1y 3mo", "4mo 4d", "12d", "Today".
 *
 * Warranty / guarantee are stored as a Duration measured from the purchase
 * date; the expiry date and remaining time are derived here.
 */

const MS_PER_DAY = 86_400_000;
const EXPIRING_SOON_DAYS = 30;

export function daysSince(dateInput: string | Date): number {
  const date = new Date(dateInput);
  const diff = Date.now() - date.getTime();
  return Math.floor(diff / MS_PER_DAY);
}

/**
 * Clear, prominent "time owned" for the card corner — the headline signal.
 * Keeps the two largest non-zero units, e.g. "1y 3mo", "4mo 4d", "12d", "Today".
 */
export function timeOwnedCompact(dateInput: string | Date): string {
  const start = new Date(dateInput);
  const now = new Date();
  if (start.getTime() >= now.getTime()) return "Today";
  const { years, months, days } = calendarParts(start, now);
  const bits: string[] = [];
  if (years) bits.push(`${years}y`);
  if (months) bits.push(`${months}mo`);
  if (days) bits.push(`${days}d`);
  if (bits.length === 0) return "Today";
  return bits.slice(0, 2).join(" ");
}

/** Calendar-accurate breakdown between two dates, assuming `to` >= `from`. */
function calendarParts(from: Date, to: Date): Duration {
  let years = to.getFullYear() - from.getFullYear();
  let months = to.getMonth() - from.getMonth();
  let days = to.getDate() - from.getDate();

  if (days < 0) {
    months -= 1;
    // Borrow the number of days in the month preceding `to`.
    days += new Date(to.getFullYear(), to.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}

/** "2 years 3 months" from parts; keeps the largest `maxUnits` non-zero units. */
function partsLabel(parts: Duration, maxUnits = 2): string {
  const bits: string[] = [];
  if (parts.years)
    bits.push(`${parts.years} year${parts.years === 1 ? "" : "s"}`);
  if (parts.months)
    bits.push(`${parts.months} month${parts.months === 1 ? "" : "s"}`);
  if (parts.days) bits.push(`${parts.days} day${parts.days === 1 ? "" : "s"}`);
  if (bits.length === 0) return "today";
  return bits.slice(0, maxUnits).join(" ");
}

/** Human-readable time owned, e.g. "2 years 3 months". */
export function activeDuration(dateInput: string | Date): string {
  const start = new Date(dateInput);
  const now = new Date();
  if (start.getTime() > now.getTime()) return "Not yet active";
  const label = partsLabel(calendarParts(start, now));
  return label === "today" ? "Today" : label;
}

/** True when a coverage duration actually represents time (not null / all-zero). */
export function isCoverage(duration: Duration | null | undefined): boolean {
  return Boolean(
    duration &&
    (duration.years > 0 || duration.months > 0 || duration.days > 0),
  );
}

/** Full label for a stored coverage, e.g. "5 years 2 months 10 days". */
export function formatDuration(duration: Duration): string {
  const bits: string[] = [];
  if (duration.years)
    bits.push(`${duration.years} year${duration.years === 1 ? "" : "s"}`);
  if (duration.months)
    bits.push(`${duration.months} month${duration.months === 1 ? "" : "s"}`);
  if (duration.days)
    bits.push(`${duration.days} day${duration.days === 1 ? "" : "s"}`);
  return bits.join(" ") || "—";
}

/** Purchase date + coverage duration = expiry date. */
export function addDuration(
  dateInput: string | Date,
  duration: Duration,
): Date {
  const base = new Date(dateInput);
  base.setFullYear(base.getFullYear() + duration.years);
  base.setMonth(base.getMonth() + duration.months);
  base.setDate(base.getDate() + duration.days);
  return base;
}

export type CoverageState = "active" | "expiring" | "expired";

export interface CoverageStatus {
  state: CoverageState;
  expiresAt: Date;
  /** e.g. "1 year 3 months left" or "Expired 2 months ago". */
  detail: string;
}

/** Resolve a coverage into its live status, or null when there is no coverage. */
export function coverageStatus(
  purchaseDate: string | Date,
  duration: Duration | null | undefined,
): CoverageStatus | null {
  if (!duration || !isCoverage(duration)) return null;

  const expiresAt = addDuration(purchaseDate, duration);
  const now = new Date();
  const msLeft = expiresAt.getTime() - now.getTime();

  if (msLeft > 0) {
    const daysLeft = Math.ceil(msLeft / MS_PER_DAY);
    const label = partsLabel(calendarParts(now, expiresAt));
    return {
      state: daysLeft <= EXPIRING_SOON_DAYS ? "expiring" : "active",
      expiresAt,
      detail: label === "today" ? "Less than a day left" : `${label} left`,
    };
  }

  const label = partsLabel(calendarParts(expiresAt, now));
  return {
    state: "expired",
    expiresAt,
    detail: label === "today" ? "Expired today" : `Expired ${label} ago`,
  };
}

export function formatDate(dateInput: string | Date): string {
  return new Date(dateInput).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Bangladeshi Taka sign (U+09F3). */
export const TAKA = "৳";

/** e.g. "৳1,299" or "৳749.50". Prices are shown in BDT. */
export function formatPrice(price: number): string {
  const amount = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(price) ? price : 0);
  return `${TAKA}${amount}`;
}

/** Convert any date to a value for <input type="date"> (YYYY-MM-DD). */
export function toDateInputValue(dateInput: string | Date): string {
  const d = new Date(dateInput);
  const offset = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 10);
}

/** Today's date as a value for <input type="date">. */
export function todayInputValue(): string {
  return toDateInputValue(new Date());
}
