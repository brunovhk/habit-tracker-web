import { apiClient } from '@/core/http/api-client';
import { checkInListSchema, checkInSchema, type CheckIn } from '../schemas/check-in.schemas';

export interface CreateCheckInPayload {
  /** Defaults to today in the goal's timezone, decided by the server. */
  date?: string;
  note?: string;
}

export async function fetchCheckIns(goalId: string, month: string): Promise<CheckIn[]> {
  const response = await apiClient.get<unknown>(`/goals/${goalId}/check-ins`, {
    params: { month },
  });
  return checkInListSchema.parse(response.data);
}

export async function createCheckIn(
  goalId: string,
  payload: CreateCheckInPayload = {},
): Promise<CheckIn> {
  const response = await apiClient.post<unknown>(`/goals/${goalId}/check-ins`, payload);
  return checkInSchema.parse(response.data);
}

export async function deleteCheckIn(goalId: string, date: string): Promise<void> {
  await apiClient.delete(`/goals/${goalId}/check-ins/${date}`);
}
