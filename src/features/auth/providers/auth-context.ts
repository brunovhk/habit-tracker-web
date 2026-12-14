import { createContext } from 'react';
import type { User } from '../schemas/auth.schemas';

/** `unavailable` means the session could not be checked (rate limited), not that the user is signed out. */
export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'unavailable';

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  /** Checks the session again after an `unavailable` result. */
  retry: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
