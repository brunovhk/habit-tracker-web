import { TZDate } from '@date-fns/tz';
import { addMonths, eachDayOfInterval, endOfMonth, format, getDay } from 'date-fns';

// Calendar days are plain `YYYY-MM-DD` strings, so the math runs in UTC: the day a check-in
// belongs to was already decided in the goal's timezone by the API and by `todayIn`.

function startOfMonthUtc(month: string): TZDate {
  return new TZDate(`${month}-01T00:00:00Z`, 'UTC');
}

export interface MonthGrid {
  /** Every day of the month, `YYYY-MM-DD`, in order. */
  days: string[];
  /** Empty cells before day 1 so the first day lands on its weekday (weeks start on Sunday). */
  leadingBlanks: number;
}

export function monthGrid(month: string): MonthGrid {
  const start = startOfMonthUtc(month);
  const days = eachDayOfInterval({ start, end: endOfMonth(start) }).map((day) =>
    format(day, 'yyyy-MM-dd'),
  );
  return { days, leadingBlanks: getDay(start) };
}

/** The month (`YYYY-MM`) `delta` months away from `month`. */
export function shiftMonth(month: string, delta: number): string {
  return format(addMonths(startOfMonthUtc(month), delta), 'yyyy-MM');
}

/** `December 2026` */
export function formatMonthLabel(month: string): string {
  return format(startOfMonthUtc(month), 'MMMM yyyy');
}

/** `Sunday, December 13, 2026` */
export function formatDayLabel(day: string): string {
  return format(new TZDate(`${day}T00:00:00Z`, 'UTC'), 'EEEE, MMMM d, yyyy');
}

/** The day `delta` days away from `day` (`YYYY-MM-DD`). */
export function shiftDay(day: string, delta: number): string {
  const date = new TZDate(`${day}T00:00:00Z`, 'UTC');
  date.setDate(date.getDate() + delta);
  return format(date, 'yyyy-MM-dd');
}

/** The weekday of a calendar day, `0` for Sunday to `6` for Saturday. */
export function weekdayOf(day: string): number {
  return getDay(new TZDate(`${day}T00:00:00Z`, 'UTC'));
}

/** The `count` months ending at `month`, oldest first. */
export function monthsEndingAt(month: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => shiftMonth(month, index + 1 - count));
}

/** `Dec` */
export function formatShortMonth(month: string): string {
  return format(startOfMonthUtc(month), 'MMM');
}
