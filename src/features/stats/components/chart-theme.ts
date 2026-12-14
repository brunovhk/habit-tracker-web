/** Chart colors: indigo for the series that matters, amber for the record (3.2:1 on white). */
export const CHART_COLORS = {
  accent: '#4f46e5', // indigo-600
  record: '#d97706', // amber-600
  grid: '#e2e8f0', // slate-200
  text: '#475569', // slate-600
} as const;

/** Height of a horizontal bar chart with one row (or group of bars) per goal. */
export function chartHeight(rows: number, barsPerRow: number): number {
  return 48 + rows * (barsPerRow * 14 + 22);
}

export function truncate(text: string, max = 22): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** Axis tick for a goal name (Wrapped so Recharts' tick index is never mistaken for a length). */
export function formatGoalTick(value: string, narrow = false): string {
  return truncate(value, narrow ? 13 : 22);
}

/** Below Tailwind's `sm` breakpoint the goal names get less room. */
export const NARROW_QUERY = '(max-width: 639px)';

export function formatDays(value: unknown): string {
  return `${String(value)} days`;
}

export function formatPercent(value: unknown): string {
  return `${String(value)}%`;
}
