import { useQuery } from '@tanstack/react-query';
import { fetchGoal, fetchGoals } from '../api/goals.api';
import { goalKeys } from '../api/goal.keys';
import type { GoalFilter } from '../schemas/goal.schemas';

export function useGoals(filter: GoalFilter) {
  return useQuery({
    queryKey: goalKeys.list(filter),
    queryFn: () => fetchGoals(filter),
  });
}

export function useGoal(id: string) {
  return useQuery({
    queryKey: goalKeys.detail(id),
    queryFn: () => fetchGoal(id),
  });
}
