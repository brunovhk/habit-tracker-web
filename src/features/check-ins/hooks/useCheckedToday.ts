import { useQueries } from '@tanstack/react-query';
import type { Goal } from '@/features/goals/schemas/goal.schemas';
import { effectiveTimezone, monthOf, todayIn } from '@/shared/utils/dates';
import { fetchCheckIns } from '../api/check-ins.api';
import { checkInKeys } from '../api/check-in.keys';

/**
 * Which goals already have a check-in for today (in each goal's own timezone).
 * Reads the same current-month queries the check-in toggles use, so it updates with
 * their optimistic changes.
 */
export function useCheckedToday(goals: readonly Goal[], userTimezone: string) {
  return useQueries({
    queries: goals.map((goal) => {
      const today = todayIn(effectiveTimezone(goal.timezone, userTimezone));
      const month = monthOf(today);
      return {
        queryKey: checkInKeys.list(goal.id, month),
        queryFn: () => fetchCheckIns(goal.id, month),
      };
    }),
    combine: (results) => {
      const checked = new Set<string>();
      results.forEach((result, index) => {
        const goal = goals[index];
        if (!goal || !result.data) {
          return;
        }
        const today = todayIn(effectiveTimezone(goal.timezone, userTimezone));
        if (result.data.some((checkIn) => checkIn.date === today)) {
          checked.add(goal.id);
        }
      });
      return { checked, isPending: results.some((result) => result.isPending) };
    },
  });
}
