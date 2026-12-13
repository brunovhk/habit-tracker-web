import { useQuery } from '@tanstack/react-query';
import { fetchGoalStats } from '../api/stats.api';
import { statsKeys } from '../api/stats.keys';

export function useGoalStats(goalId: string) {
  return useQuery({
    queryKey: statsKeys.detail(goalId),
    queryFn: () => fetchGoalStats(goalId),
  });
}
