import { z } from 'zod';

export const envSchema = z.object({
  VITE_API_BASE_URL: z
    .string()
    .min(1, 'VITE_API_BASE_URL is required')
    .refine((value) => value.startsWith('/') || URL.canParse(value), {
      error: 'VITE_API_BASE_URL must be an absolute URL or a path starting with "/"',
    })
    .transform((value) => value.replace(/\/+$/, '')),
  // A public demo account shown on the sign-in page. Both are set or neither is.
  VITE_DEMO_EMAIL: z.string().trim().optional(),
  VITE_DEMO_PASSWORD: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export interface DemoAccount {
  email: string;
  password: string;
}

/** The demo account to offer on the sign-in page, or null when none is configured. */
export function getDemoAccount(source: Env): DemoAccount | null {
  const email = source.VITE_DEMO_EMAIL;
  const password = source.VITE_DEMO_PASSWORD;
  return email && password ? { email, password } : null;
}

export function parseEnv(source: Record<string, unknown>): Env {
  const result = envSchema.safeParse(source);
  if (
    result.success &&
    Boolean(result.data.VITE_DEMO_EMAIL) !== Boolean(result.data.VITE_DEMO_PASSWORD)
  ) {
    throw new Error(
      'Invalid environment configuration: set both VITE_DEMO_EMAIL and VITE_DEMO_PASSWORD, or neither',
    );
  }
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return result.data;
}

export const env: Env = parseEnv(import.meta.env);
