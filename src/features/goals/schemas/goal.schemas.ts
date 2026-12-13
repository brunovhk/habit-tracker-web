import { z } from 'zod';
import { isValidTimezone } from '@/features/auth/schemas/auth.schemas';

export const goalSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  /** `null` means the goal follows its owner's timezone. */
  timezone: z.string().nullable(),
  isArchived: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Goal = z.infer<typeof goalSchema>;

export const goalListSchema = z.array(goalSchema);

export const goalFormSchema = z.object({
  title: z.string().trim().min(1, 'Enter a title').max(120, 'Use at most 120 characters'),
  description: z.string().trim().max(1000, 'Use at most 1000 characters'),
  /** An empty value keeps the owner's timezone. */
  timezone: z
    .string()
    .trim()
    .refine((value) => value === '' || isValidTimezone(value), 'Choose a valid timezone'),
});

export type GoalFormValues = z.infer<typeof goalFormSchema>;

export type GoalFilter = 'active' | 'archived' | 'all';

export const GOAL_FILTERS: readonly GoalFilter[] = ['active', 'archived', 'all'];
