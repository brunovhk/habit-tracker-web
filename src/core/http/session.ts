import axios from 'axios';
import { z } from 'zod';
import { env } from '@/core/config/env';
import { setAccessToken } from '@/core/auth/token-store';
import { normalizeError } from './api-error';

const accessTokenResponseSchema = z.object({ accessToken: z.string().min(1) });

/** A client without interceptors, so a failing refresh can never trigger another refresh. */
export const bareClient = axios.create({
  baseURL: env.VITE_API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let inflightRefresh: Promise<string> | null = null;

async function requestNewAccessToken(): Promise<string> {
  try {
    const response = await bareClient.post<unknown>('/auth/refresh');
    const { accessToken } = accessTokenResponseSchema.parse(response.data);
    setAccessToken(accessToken);
    return accessToken;
  } catch (error: unknown) {
    throw normalizeError(error);
  }
}

/**
 * Single-flight refresh. Refresh tokens are single-use and reuse revokes every
 * session, so concurrent callers (parallel 401s, React StrictMode) must share
 * one request.
 */
export function refreshSession(): Promise<string> {
  inflightRefresh ??= requestNewAccessToken().finally(() => {
    inflightRefresh = null;
  });
  return inflightRefresh;
}
