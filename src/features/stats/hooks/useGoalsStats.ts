import { useQueries } from '@tanstack/react-query';
import { fetchGoalStats } from '../api/stats.api';
import { statsKeys } from '../api/stats.keys';
import type { GoalStats } from '../schemas/stats.schemas';

export interface GoalsStatsResult {
  /** Stats by goal id, only for the goals that have loaded. */
  byGoal: ReadonlyMap<string, GoalStats>;
  isPending: boolean;
  isError: boolean;
  /** Retries only the goals whose stats failed. */
  refetch: () => void;
}

/** Stats for many goals at once. Shares the cache with `useGoalStats`, so cards stay in sync. */
export function useGoalsStats(goalIds: readonly string[]): GoalsStatsResult {
  return useQueries({
    queries: goalIds.map((goalId) => ({
      queryKey: statsKeys.detail(goalId),
      queryFn: () => fetchGoalStats(goalId),
    })),
    combine: (results) => {
      const byGoal = new Map<string, GoalStats>();
      results.forEach((result, index) => {
        const goalId = goalIds[index];
        if (goalId !== undefined && result.data) {
          byGoal.set(goalId, result.data);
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
