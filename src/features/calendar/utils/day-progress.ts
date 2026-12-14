import { goalsOnDay, type TrackedGoal } from '@/features/check-ins/utils/tracking';

export interface DayProgress {
  /** Goals checked in that day. */
  done: number;
  /** Goals that counted that day. */
  total: number;
}

export function dayProgress(
  tracked: readonly TrackedGoal[],
  checked: ReadonlyMap<string, ReadonlySet<string>>,
  day: string,
): DayProgress {
  const goals = goalsOnDay(tracked, day);
  const doneIds = checked.get(day);
  return {
    total: goals.length,
    done: goals.filter((item) => doneIds?.has(item.goal.id)).length,
  };
}
