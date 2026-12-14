import axios, { isAxiosError } from 'axios';
import { toast } from 'sonner';
import { env } from '@/core/config/env';
import { clearAccessToken, emitSessionExpired, getAccessToken } from '@/core/auth/token-store';
import { pluralize } from '@/shared/utils/format';
import { normalizeError } from './api-error';
import { refreshSession } from './session';

declare module 'axios' {
  interface InternalAxiosRequestConfig {
    /** Set once a request was retried after a silent refresh. */
    _retried?: boolean;
  }
}

const AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];
const RATE_LIMIT_TOAST_ID = 'rate-limit';

function isAuthPath(url: string | undefined): boolean {
  return AUTH_PATHS.some((path) => url?.startsWith(path));
}

export const apiClient = axios.create({
  baseURL: env.VITE_API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (
      isAxiosError(error) &&
      error.response?.status === 401 &&
      error.config &&
      !error.config._retried &&
      !isAuthPath(error.config.url)
    ) {
      const request = error.config;
      request._retried = true;

      let token: string;
      try {
        token = await refreshSession();
      } catch {
        clearAccessToken();
        emitSessionExpired();
        throw normalizeError(error);
      }

      request.headers.set('Authorization', `Bearer ${token}`);
      return apiClient.request(request);
    }

    const apiError = normalizeError(error);
    if (apiError.status === 429) {
      toast.error(apiError.message, {
        id: RATE_LIMIT_TOAST_ID,
        ...(apiError.retryAfterSeconds !== null && {
          description: `Try again in ${pluralize(apiError.retryAfterSeconds, 'second')}.`,
        }),
      });
    }
    throw apiError;
  },
);
