export const statsKeys = {
  all: ['stats'] as const,
  detail: (goalId: string) => [...statsKeys.all, goalId] as const,
};
