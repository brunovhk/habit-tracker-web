import { z } from 'zod';

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string().nullable(),
  timezone: z.string(),
  createdAt: z.string(),
});

export type User = z.infer<typeof userSchema>;

const emailField = z
  .string()
  .trim()
  .min(1, 'Enter your email')
  .max(254, 'Use at most 254 characters')
  .pipe(z.email('Enter a valid email address'));

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password'),
});

export type LoginValues = z.infer<typeof loginSchema>;

export function isValidTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const registerSchema = z
  .object({
    name: z.string().trim().max(100, 'Use at most 100 characters'),
    email: emailField,
    password: z.string().min(8, 'Use at least 8 characters').max(128, 'Use at most 128 characters'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
    timezone: z.string().refine(isValidTimezone, 'Choose a valid timezone'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    error: 'Passwords do not match',
  });

export type RegisterValues = z.infer<typeof registerSchema>;
