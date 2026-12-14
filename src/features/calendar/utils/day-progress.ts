import type { CheckIn } from '@/features/check-ins/schemas/check-in.schemas';
import { goalsOnDay, type TrackedGoal } from '@/features/check-ins/utils/tracking';

/** For every day, the ids of the goals that were checked in. */
export function checkedByDay(
  byGoal: ReadonlyMap<string, readonly CheckIn[]>,
): Map<string, Set<string>> {
  const result = new Map<string, Set<string>>();
  byGoal.forEach((checkIns, goalId) => {
    checkIns.forEach((checkIn) => {
      const goals = result.get(checkIn.date) ?? new Set<string>();
      goals.add(goalId);
      result.set(checkIn.date, goals);
    });
  });
  return result;
}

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
