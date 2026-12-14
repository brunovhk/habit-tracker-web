import { pluralize } from '@/shared/utils/format';

export function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 12) {
    return 'Good morning';
  }
  return hour < 18 ? 'Good afternoon' : 'Good evening';
}

/** One encouraging line about today. A day without a check-in is never framed as a failure. */
export function todayMessage(checked: number, total: number): string {
  if (total > 0 && checked === total) {
    return 'Every goal is checked in. Nice work.';
  }
  const left = total - checked;
  return checked === 0
    ? `${pluralize(left, 'goal')} to check in today.`
    : `${String(checked)} done, ${String(left)} to go.`;
}
