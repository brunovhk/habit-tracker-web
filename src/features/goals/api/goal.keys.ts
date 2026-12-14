import type { GoalFilter } from '../schemas/goal.schemas';

export const goalKeys = {
  all: ['goals'] as const,
  lists: () => [...goalKeys.all, 'list'] as const,
  list: (filter: GoalFilter) => [...goalKeys.lists(), filter] as const,
  detail: (id: string) => [...goalKeys.all, 'detail', id] as const,
};
