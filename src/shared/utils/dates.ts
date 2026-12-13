import { TZDate } from '@date-fns/tz';
import { format } from 'date-fns';

/** The calendar day (`YYYY-MM-DD`) it currently is in the given IANA timezone. */
export function todayIn(timezone: string, now: Date | number = Date.now()): string {
  const timestamp = now instanceof Date ? now.getTime() : now;
  return format(new TZDate(timestamp, timezone), 'yyyy-MM-dd');
}

/** The month (`YYYY-MM`) a calendar day (`YYYY-MM-DD`) belongs to. */
export function monthOf(day: string): string {
  return day.slice(0, 7);
}

/** A goal without its own timezone follows the owner's. */
export function effectiveTimezone(goalTimezone: string | null, userTimezone: string): string {
  return goalTimezone ?? userTimezone;
}
