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

/** Restores a session on page load: the refresh cookie yields a token, then the user is loaded. */
async function bootstrapSession(): Promise<User | null> {
  try {
    await refreshSession();
    return await fetchCurrentUser();
  } catch (error: unknown) {
    clearAccessToken();
    if (isApiError(error)) {
      return null;
    }
    throw error;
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
    const user = session.data ?? null;
    if (session.isPending) {
      return { status: 'loading', user: null };
    }
    return { status: user ? 'authenticated' : 'unauthenticated', user };
  }, [session.data, session.isPending]);

  return <AuthContext value={value}>{children}</AuthContext>;
}
