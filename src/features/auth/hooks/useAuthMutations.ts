import { useMutation, useQueryClient } from '@tanstack/react-query';
import { clearAccessToken } from '@/core/auth/token-store';
import { login, logout, register, type RegisterPayload } from '../api/auth.api';
import { authKeys } from '../api/auth.keys';
import type { LoginValues, User } from '../schemas/auth.schemas';

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation<User, Error, LoginValues>({
    mutationFn: login,
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.session(), user);
    },
  });
}

/** Creates the account, then signs in with the same credentials. */
export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation<User, Error, RegisterPayload>({
    mutationFn: async (payload) => {
      await register(payload);
      return login({ email: payload.email, password: payload.password });
    },
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.session(), user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      clearAccessToken();
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== authKeys.all[0] });
      queryClient.setQueryData(authKeys.session(), null);
    },
  });
}
