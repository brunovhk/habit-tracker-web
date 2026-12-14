import { isAxiosError } from 'axios';
import { z } from 'zod';

const apiErrorBodySchema = z.object({
  message: z.union([z.string(), z.array(z.string())]),
});

const FALLBACK_MESSAGES: Record<number, string> = {
  400: 'The request is invalid.',
  401: 'You need to sign in to continue.',
  403: 'You are not allowed to do that.',
  404: 'We could not find what you were looking for.',
  409: 'This conflicts with existing data.',
  422: 'The request could not be processed.',
  429: 'Too many requests. Please wait a moment and try again.',
};

/** A normalized API failure. `status` is `null` when no response was received. */
export class ApiError extends Error {
  readonly status: number | null;
  /** Every message the API reported, e.g. one per failed validation rule. */
  readonly messages: readonly string[];
  /** From the `Retry-After` header of a 429, when the browser exposes it. */
  readonly retryAfterSeconds: number | null;

  constructor(
    message: string,
    status: number | null,
    messages: readonly string[] = [],
    retryAfterSeconds: number | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.messages = messages;
    this.retryAfterSeconds = retryAfterSeconds;
  }

  get isNetworkError(): boolean {
    return this.status === null;
  }
}

/** `Retry-After` as a number of seconds; an HTTP date or anything unreadable gives `null`. */
function parseRetryAfter(value: unknown): number | null {
  const text = typeof value === 'number' ? String(value) : value;
  if (typeof text !== 'string' || !/^\d+$/.test(text.trim())) {
    return null;
  }
  const seconds = Number(text);
  return seconds > 0 ? seconds : null;
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function normalizeError(error: unknown): ApiError {
  if (isApiError(error)) {
    return error;
  }

  if (isAxiosError(error)) {
    if (!error.response) {
      return new ApiError('Cannot reach the server. Check your connection and try again.', null);
    }

    const status = error.response.status;
    const data: unknown = error.response.data;
    const parsed = apiErrorBodySchema.safeParse(data);
    const messages = parsed.success ? [parsed.data.message].flat() : [];

    return new ApiError(
      messages[0] ?? FALLBACK_MESSAGES[status] ?? 'Something went wrong. Please try again.',
      status,
      messages,
      status === 429 ? parseRetryAfter(error.response.headers['retry-after']) : null,
    );
  }

  return new ApiError(error instanceof Error ? error.message : 'Unexpected error', null);
}

/**
 * Maps class-validator messages ("email must be an email") onto form fields by
 * their leading property name. Messages that match no field are ignored.
 */
export function mapFieldErrors<Field extends string>(
  messages: readonly string[],
  fields: readonly Field[],
): Partial<Record<Field, string>> {
  const result: Partial<Record<Field, string>> = {};

  for (const message of messages) {
    const field = fields.find((name) => message.startsWith(`${name} `));
    if (field && !result[field]) {
      result[field] = message;
    }
  }

  return result;
}
