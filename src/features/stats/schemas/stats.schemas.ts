import { z } from 'zod';

export const goalStatsSchema = z.object({
  currentStreak: z.number(),
  longestStreak: z.number(),
  completionRate: z.number(),
  totalCheckIns: z.number(),
});

export type GoalStats = z.infer<typeof goalStatsSchema>;
