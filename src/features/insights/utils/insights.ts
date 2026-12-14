import { goalsOnDay, type TrackedGoal } from '@/features/check-ins/utils/tracking';
import { monthGrid, weekdayOf } from '@/shared/utils/calendar';

export interface DayActivity {
  /** Goals checked in that day. */
  done: number;
  /** Goals that counted that day. */
  total: number;
}

export interface Rate {
  done: number;
  possible: number;
  /** 0 to 100, one decimal. */
  rate: number;
}

function rateOf(done: number, possible: number): number {
  return possible === 0 ? 0 : Math.round((done / possible) * 1000) / 10;
}

/** Every day of the months, up to and including `today`. */
export function periodDays(months: readonly string[], today: string): string[] {
  return months.flatMap((month) => monthGrid(month).days).filter((day) => day <= today);
}

/**
 * For each day, the goals that counted and the ones checked in. A goal's open "today" is left
 * out until it is checked in, because the day is not over, like the API's completion rate.
 */
export function activityByDay(
  tracked: readonly TrackedGoal[],
  checked: ReadonlyMap<string, ReadonlySet<string>>,
  days: readonly string[],
): Map<string, DayActivity> {
  const activity = new Map<string, DayActivity>();
  days.forEach((day) => {
    const doneIds = checked.get(day);
    let done = 0;
    let total = 0;
    goalsOnDay(tracked, day).forEach((item) => {
      const isDone = doneIds?.has(item.goal.id) ?? false;
      if (!isDone && day === item.today) {
        return;
      }
      total += 1;
      if (isDone) {
        done += 1;
      }
    });
    activity.set(day, { done, total });
  });
  return activity;
}

export interface ActivitySummary {
  checkIns: number;
  /** Days with at least one check-in. */
  activeDays: number;
  /** Days in the period that had at least one goal. */
  trackedDays: number;
  /** Days on which every goal that counted was checked in. */
  perfectDays: number;
}

export function summarizeActivity(activity: ReadonlyMap<string, DayActivity>): ActivitySummary {
  const summary: ActivitySummary = { checkIns: 0, activeDays: 0, trackedDays: 0, perfectDays: 0 };
  activity.forEach(({ done, total }) => {
    summary.checkIns += done;
    if (total > 0) {
      summary.trackedDays += 1;
    }
    if (done > 0) {
      summary.activeDays += 1;
    }
    if (total > 0 && done === total) {
      summary.perfectDays += 1;
    }
  });
  return summary;
}

export interface WeekdayRate extends Rate {
  /** `0` for Sunday to `6` for Saturday. */
  weekday: number;
}

/** The share of goal-days done on each weekday. */
export function weekdayRates(activity: ReadonlyMap<string, DayActivity>): WeekdayRate[] {
  const totals = Array.from({ length: 7 }, () => ({ done: 0, possible: 0 }));
  activity.forEach(({ done, total }, day) => {
    const bucket = totals[weekdayOf(day)];
    if (bucket) {
      bucket.done += done;
      bucket.possible += total;
    }
  });
  return totals.map((bucket, weekday) => ({
    weekday,
    ...bucket,
    rate: rateOf(bucket.done, bucket.possible),
  }));
}

/** The weekday with the highest rate, or `null` when nothing counted. The earliest day wins ties. */
export function bestWeekday(rates: readonly WeekdayRate[]): WeekdayRate | null {
  return rates.reduce<WeekdayRate | null>((best, current) => {
    if (current.possible === 0) {
      return best;
    }
    return best === null || current.rate > best.rate ? current : best;
  }, null);
}

export interface MonthRate extends Rate {
  month: string;
}

/** The share of goal-days done in each month. */
export function monthRates(
  activity: ReadonlyMap<string, DayActivity>,
  months: readonly string[],
): MonthRate[] {
  return months.map((month) => {
    let done = 0;
    let possible = 0;
    activity.forEach((value, day) => {
      if (day.startsWith(month)) {
        done += value.done;
        possible += value.total;
      }
    });
    return { month, done, possible, rate: rateOf(done, possible) };
  });
}

export interface GoalRate extends Rate {
  id: string;
  title: string;
}

/** For each goal, the share of its days in the period that were checked in. */
export function goalRates(
  tracked: readonly TrackedGoal[],
  checked: ReadonlyMap<string, ReadonlySet<string>>,
  days: readonly string[],
): GoalRate[] {
  return tracked.flatMap((item) => {
    let done = 0;
    let possible = 0;
    days.forEach((day) => {
      if (day < item.start || day > item.today) {
        return;
      }
      const isDone = checked.get(day)?.has(item.goal.id) ?? false;
      if (!isDone && day === item.today) {
        return;
      }
      possible += 1;
      if (isDone) {
        done += 1;
      }
    });
    return possible === 0
      ? []
      : [
          {
            id: item.goal.id,
            title: item.goal.title,
            done,
            possible,
            rate: rateOf(done, possible),
          },
        ];
  });
}
