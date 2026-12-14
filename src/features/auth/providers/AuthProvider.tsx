import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, type ReactNode } from 'react';
import { toast } from 'sonner';
import { clearAccessToken, onSessionExpired } from '@/core/auth/token-store';
import { isApiError } from '@/core/http/api-error';
import { refreshSession } from '@/core/http/session';
import { authKeys } from '../api/auth.keys';
import { fetchCurrentUser } from '../api/auth.api';
import type { User } from '../schemas/auth.schemas';
import { AuthContext, type AuthContextValue } from './auth-context';

/**
 * Restores a session on page load: the refresh cookie yields a token, then the user is loaded.
 * A rate limit (429) says nothing about the cookie, so it is rethrown instead of being read as
 * "signed out", and the user can try again.
 */
async function bootstrapSession(): Promise<User | null> {
  try {
    await refreshSession();
    return await fetchCurrentUser();
  } catch (error: unknown) {
    clearAccessToken();
    if (isApiError(error) && error.status === 429) {
      throw error;
    }
    // Anything else (no session, unreachable API, malformed profile) means signed out.
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const session = useQuery({
    queryKey: authKeys.session(),
    queryFn: bootstrapSession,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });

  useEffect(
    () =>
      onSessionExpired(() => {
        queryClient.setQueryData(authKeys.session(), null);
        toast.info('Your session expired. Please sign in again.');
      }),
    [queryClient],
  );

  const value = useMemo<AuthContextValue>(() => {
    const retry = () => {
      void session.refetch();
    };
    const user = session.data ?? null;
    if (session.isPending || (session.isError && session.isFetching)) {
      return { status: 'loading', user: null, retry };
    }
    if (session.isError) {
      return { status: 'unavailable', user: null, retry };
    }
    return { status: user ? 'authenticated' : 'unauthenticated', user, retry };
  }, [session]);

  return <AuthContext value={value}>{children}</AuthContext>;
}
