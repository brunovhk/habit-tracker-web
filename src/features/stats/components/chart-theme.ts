/** Chart colors: one accent for the series that matters, a quiet gray for context. */
export const CHART_COLORS = {
  accent: '#4f46e5', // indigo-600
  context: '#cbd5e1', // slate-300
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

/** Axis tick for a goal name (Recharts passes the index as a second argument, so do not pass `truncate` directly). */
export function formatGoalTick(value: string): string {
  return truncate(value);
}

export function formatDays(value: unknown): string {
  return `${String(value)} days`;
}

export function formatPercent(value: unknown): string {
  return `${String(value)}%`;
}
