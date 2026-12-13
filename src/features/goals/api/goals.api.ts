import { apiClient } from '@/core/http/api-client';
import { goalListSchema, goalSchema, type Goal, type GoalFilter } from '../schemas/goal.schemas';

export interface CreateGoalPayload {
  title: string;
  description?: string;
  timezone?: string;
}

export interface UpdateGoalPayload {
  title?: string;
  /** `null` clears the description. */
  description?: string | null;
  /** `null` falls back to the owner's timezone. */
  timezone?: string | null;
  isArchived?: boolean;
}

const ARCHIVED_PARAM: Record<GoalFilter, boolean | undefined> = {
  active: false,
  archived: true,
  all: undefined,
};

export async function fetchGoals(filter: GoalFilter): Promise<Goal[]> {
  const response = await apiClient.get<unknown>('/goals', {
    params: { archived: ARCHIVED_PARAM[filter] },
  });
  return goalListSchema.parse(response.data);
}

export async function fetchGoal(id: string): Promise<Goal> {
  const response = await apiClient.get<unknown>(`/goals/${id}`);
  return goalSchema.parse(response.data);
}

export async function createGoal(payload: CreateGoalPayload): Promise<Goal> {
  const response = await apiClient.post<unknown>('/goals', payload);
  return goalSchema.parse(response.data);
}

export async function updateGoal(id: string, payload: UpdateGoalPayload): Promise<Goal> {
  const response = await apiClient.patch<unknown>(`/goals/${id}`, payload);
  return goalSchema.parse(response.data);
}

export async function deleteGoal(id: string): Promise<void> {
  await apiClient.delete(`/goals/${id}`);
}
