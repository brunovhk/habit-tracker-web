import { z } from 'zod';

export const checkInSchema = z.object({
  id: z.string(),
  goalId: z.string(),
  /** Local calendar day in the goal's timezone, `YYYY-MM-DD`. */
  date: z.string(),
  note: z.string().nullable(),
  createdAt: z.string(),
});

export type CheckIn = z.infer<typeof checkInSchema>;

export const checkInListSchema = z.array(checkInSchema);
