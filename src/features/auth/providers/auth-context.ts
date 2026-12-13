import { createContext } from 'react';
import type { User } from '../schemas/auth.schemas';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
