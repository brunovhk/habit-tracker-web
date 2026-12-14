import { apiClient } from '@/core/http/api-client';
import { goalStatsSchema, type GoalStats } from '../schemas/stats.schemas';

export async function fetchGoalStats(goalId: string): Promise<GoalStats> {
  const response = await apiClient.get<unknown>(`/goals/${goalId}/stats`);
  return goalStatsSchema.parse(response.data);
}
