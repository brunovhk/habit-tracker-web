export const checkInKeys = {
  all: ['check-ins'] as const,
  lists: () => [...checkInKeys.all, 'list'] as const,
  /** Every month of one goal, useful to drop or refresh them together. */
  goal: (goalId: string) => [...checkInKeys.lists(), goalId] as const,
  list: (goalId: string, month: string) => [...checkInKeys.goal(goalId), month] as const,
};
