import type { Goal } from '@/features/goals/schemas/goal.schemas';
import { effectiveTimezone, todayIn } from '@/shared/utils/dates';
import type { CheckIn } from '../schemas/check-in.schemas';

/** A goal together with the days it counts for, in its own timezone. */
export interface TrackedGoal {
  goal: Goal;
  /** IANA timezone that decides which day it is for this goal. */
  timezone: string;
  /** First day it counts: its creation day, or an earlier check-in. */
  start: string;
  /** Today, in the goal's timezone. */
  today: string;
}

/**
 * The days a goal counts for run from its creation (or its first check-in, when that is earlier,
 * as in the API's completion rate) to today in the goal's timezone.
 */
export function trackGoal(
  goal: Goal,
  userTimezone: string,
  checkIns: readonly CheckIn[] = [],
  now: Date | number = Date.now(),
): TrackedGoal {
  const timezone = effectiveTimezone(goal.timezone, userTimezone);
  const created = todayIn(timezone, new Date(goal.createdAt));
  const earliest = checkIns.reduce(
    (first, checkIn) => (checkIn.date < first ? checkIn.date : first),
    created,
  );
  return { goal, timezone, start: earliest, today: todayIn(timezone, now) };
}

/** The goals that count on a calendar day: created by then, and not in that goal's future. */
export function goalsOnDay(tracked: readonly TrackedGoal[], day: string): TrackedGoal[] {
  return tracked.filter((item) => day >= item.start && day <= item.today);
}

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
