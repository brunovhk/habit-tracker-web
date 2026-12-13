import { z } from 'zod';
import { apiClient } from '@/core/http/api-client';
import { setAccessToken } from '@/core/auth/token-store';
import {
  userSchema,
  type LoginValues,
  type RegisterValues,
  type User,
} from '../schemas/auth.schemas';

const accessTokenResponseSchema = z.object({ accessToken: z.string().min(1) });

export type RegisterPayload = Pick<RegisterValues, 'email' | 'password' | 'timezone'> & {
  name?: string;
};

export async function fetchCurrentUser(): Promise<User> {
  const response = await apiClient.get<unknown>('/auth/me');
  return userSchema.parse(response.data);
}

export async function register(payload: RegisterPayload): Promise<User> {
  const response = await apiClient.post<unknown>('/auth/register', payload);
  return userSchema.parse(response.data);
}

/** Signs in, keeps the access token in memory (the API sets the refresh cookie) and loads the user. */
export async function login(credentials: LoginValues): Promise<User> {
  const response = await apiClient.post<unknown>('/auth/login', credentials);
  setAccessToken(accessTokenResponseSchema.parse(response.data).accessToken);
  return fetchCurrentUser();
}

export async function logout(): Promise<void> {
  await apiClient.post('/auth/logout');
}
