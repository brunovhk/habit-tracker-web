import { useQueries } from '@tanstack/react-query';
import { fetchCheckIns } from '../api/check-ins.api';
import { checkInKeys } from '../api/check-in.keys';
import type { CheckIn } from '../schemas/check-in.schemas';

export interface GoalsCheckInsResult {
  /** Check-ins by goal id, for the months that have loaded so far. */
  byGoal: ReadonlyMap<string, readonly CheckIn[]>;
  isPending: boolean;
  isError: boolean;
  refetch: () => void;
}

/**
 * Check-ins of many goals over several months. Every month is its own query, shared with the
 * goal page and the dashboard, so a check-in made anywhere updates every view.
 */
export function useGoalsCheckIns(
  goalIds: readonly string[],
  months: readonly string[],
): GoalsCheckInsResult {
  const pairs = goalIds.flatMap((goalId) => months.map((month) => ({ goalId, month })));

  return useQueries({
    queries: pairs.map(({ goalId, month }) => ({
      queryKey: checkInKeys.list(goalId, month),
      queryFn: () => fetchCheckIns(goalId, month),
    })),
    combine: (results) => {
      const byGoal = new Map<string, CheckIn[]>(goalIds.map((goalId) => [goalId, []]));
      results.forEach((result, index) => {
        const pair = pairs[index];
        if (pair && result.data) {
          byGoal.get(pair.goalId)?.push(...result.data);
        }
      });
      return {
        byGoal,
        isPending: results.some((result) => result.isPending),
        isError: results.some((result) => result.isError),
        refetch: () => {
          results.forEach((result) => {
            if (result.isError) {
              void result.refetch();
            }
          });
        },
      };
    },
  });
}
